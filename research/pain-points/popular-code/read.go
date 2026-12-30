package main

import (
	"errors"
	"go/ast"
	"go/build"
	"go/importer"
	"go/parser"
	"go/token"
	"go/types"
	"io"
	"io/fs"
	"path"
	"regexp"
	"strings"
	"sync"
)

// standard reads packages of Go's standard library, one at a time.
type standard struct {
	mu   sync.Mutex
	from types.ImporterFrom
}

func newStandard() *standard {
	build.Default.CgoEnabled = false // no C compiler needed
	return &standard{from: importer.ForCompiler(token.NewFileSet(), "source", nil).(types.ImporterFrom)}
}

func (s *standard) load(path string) (*types.Package, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.from.ImportFrom(path, "", 0)
}

// project is one module. Its own packages and the standard library are read in
// full. Those of other modules are left empty, so whatever has a type of theirs
// isn't counted.
type project struct {
	path     string
	std      *standard
	fset     *token.FileSet
	context  build.Context
	code     fs.FS
	folders  map[string][]string // import path: Go files
	packages map[string]*goPackage
	order    []string
}

type goPackage struct {
	path  string
	types *types.Package
	info  *types.Info
	files []*ast.File // without tests and generated files
	texts [][]byte
	made  [][]byte // the generated files
	done  bool
}

var importsC = regexp.MustCompile(`(?m)^import "C"|^\t"C"$`)

var generated = regexp.MustCompile(`(?m)^// Code generated .* DO NOT EDIT\.\r?$`)

// read counts everything in one module.
func read(name string, code fs.FS, std *standard) (*count, error) {
	mod, err := fs.ReadFile(code, "go.mod")
	if err != nil {
		return nil, err
	}
	p := &project{std: std, fset: token.NewFileSet(), context: build.Default, code: code, folders: map[string][]string{}, packages: map[string]*goPackage{}}
	p.context.OpenFile = func(name string) (io.ReadCloser, error) { return code.Open(name) }
	p.context.JoinPath = path.Join
	c := newCount(name)
	p.path = c.dependencies(string(mod))

	err = fs.WalkDir(code, ".", func(file string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			switch base := path.Base(file); {
			case base == "vendor", base == "testdata", base == "third_party", base == "node_modules",
				file != "." && base != ".github" && strings.HasPrefix(base, "."), strings.HasPrefix(base, "_"):
				return fs.SkipDir
			}
			if !strings.Contains(file, "/") && file != "." {
				c.folder(file)
			}
			return nil
		}
		if path.Ext(file) != ".go" {
			return c.other(code, file, d)
		}
		if strings.HasSuffix(file, "_test.go") || strings.HasPrefix(file, ".github/") {
			return nil
		}
		if text, err := fs.ReadFile(code, file); err == nil && importsC.Match(text) {
			c.n["files with C"]++
		}
		importPath := path.Join(p.path, path.Dir(file))
		if len(p.folders[importPath]) == 0 {
			p.order = append(p.order, importPath)
		}
		p.folders[importPath] = append(p.folders[importPath], file)
		return nil
	})
	if err != nil {
		return nil, err
	}
	for _, importPath := range p.order {
		g, err := p.load(importPath)
		if err != nil {
			continue // no file for Linux in there
		}
		c.count(g, p)
	}
	c.fset, c.info, c.own, c.lines, c.bodies = nil, nil, nil, nil, nil // lets the code go
	return c, nil
}

// load reads one of the project's own packages and checks its types.
func (p *project) load(importPath string) (*goPackage, error) {
	if g := p.packages[importPath]; g != nil {
		if !g.done {
			return nil, errors.New("import cycle")
		}
		if g.types == nil {
			return nil, errors.New("no Go files")
		}
		return g, nil
	}
	g := &goPackage{path: importPath}
	p.packages[importPath] = g
	defer func() { g.done = true }()

	var all []*ast.File
	for _, file := range p.folders[importPath] {
		if ok, err := p.context.MatchFile(path.Dir(file), path.Base(file)); err != nil || !ok {
			continue
		}
		text, err := fs.ReadFile(p.code, file)
		if err != nil {
			return nil, err
		}
		f, err := parser.ParseFile(p.fset, file, text, parser.ParseComments|parser.SkipObjectResolution)
		if err != nil || len(all) > 0 && f.Name.Name != all[0].Name.Name {
			continue
		}
		all = append(all, f)
		if !generated.Match(text) {
			g.files, g.texts = append(g.files, f), append(g.texts, text)
		} else {
			g.made = append(g.made, text)
		}
	}
	if len(all) == 0 {
		return nil, errors.New("no Go files")
	}
	g.info = &types.Info{
		Types:      map[ast.Expr]types.TypeAndValue{},
		Defs:       map[*ast.Ident]types.Object{},
		Uses:       map[*ast.Ident]types.Object{},
		Selections: map[*ast.SelectorExpr]*types.Selection{},
	}
	conf := types.Config{Importer: p, Error: func(error) {}, FakeImportC: true}
	g.types, _ = conf.Check(importPath, p.fset, all, g.info)
	return g, nil
}

// Import is what the type checker calls for an import.
func (p *project) Import(importPath string) (*types.Package, error) {
	if importPath == "unsafe" {
		return types.Unsafe, nil
	}
	if p.own(importPath) {
		if g, err := p.load(importPath); err == nil {
			return g.types, nil
		}
	} else if first, _, _ := strings.Cut(importPath, "/"); !strings.Contains(first, ".") {
		if pkg, err := p.std.load(importPath); err == nil {
			return pkg, nil
		}
	}
	empty := types.NewPackage(importPath, packageName(importPath))
	empty.MarkComplete()
	return empty, nil
}

func (p *project) own(importPath string) bool {
	return importPath == p.path || strings.HasPrefix(importPath, p.path+"/")
}

var version = regexp.MustCompile(`^v[0-9]+$`)

// packageName guesses the name of a package from its path.
func packageName(importPath string) string {
	base := path.Base(importPath)
	if version.MatchString(base) {
		base = path.Base(path.Dir(importPath))
	}
	base, _, _ = strings.Cut(base, ".v")
	base = strings.TrimSuffix(strings.TrimPrefix(base, "go-"), "-go")
	return strings.ReplaceAll(base, "-", "")
}
