// Experimental closed-world compiler. Input: ./course in a trusted fixture module.
package main

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"go/types"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"unicode/utf8"
)

const root = "example.org/div13/"

type repo map[string]*types.Package

func (r repo) Import(path string) (*types.Package, error) {
	if r[path] == nil {
		return nil, fmt.Errorf("unresolved import %s", path)
	}
	return r[path], nil
}

type pkg struct {
	ImportPath, Dir                                           string
	GoFiles, Imports, CgoFiles, EmbedFiles, SFiles, SysoFiles []string
	files                                                     []*ast.File
	info                                                      types.Info
	code, init                                                string
	reasons                                                   []string
}

var pkgs = map[string]*pkg{}
var checked = repo{}
var fs = token.NewFileSet()
var names = map[types.Object]string{}
var order []string

func must(e error) {
	if e != nil {
		panic(e)
	}
}
func check(ok bool, msg string) {
	if !ok {
		panic(msg)
	}
}
func fail(n ast.Node) { panic(fmt.Sprintf("%s: unsupported %T", fs.Position(n.Pos()), n)) }
func quote(x string) string {
	check(utf8.ValidString(x), "invalid UTF-8")
	b, e := json.Marshal(x)
	must(e)
	return string(b)
}
func load() {
	cmd := exec.Command("go", "list", "-deps", "-json", "./course")
	cmd.Stderr = os.Stderr
	b, e := cmd.Output()
	must(e)
	d := json.NewDecoder(bytes.NewReader(b))
	for {
		p := new(pkg)
		e = d.Decode(p)
		if e == io.EOF {
			break
		}
		must(e)
		check(strings.HasPrefix(p.ImportPath, root) && len(p.CgoFiles)+len(p.EmbedFiles)+len(p.SFiles)+len(p.SysoFiles) == 0, "only local Go packages")
		for _, n := range p.GoFiles {
			f, e := parser.ParseFile(fs, filepath.Join(p.Dir, n), nil, parser.ParseComments)
			must(e)
			for _, c := range f.Comments {
				for _, l := range c.List {
					check(!strings.HasPrefix(l.Text, "//go:"), "directive")
				}
			}
			p.files = append(p.files, f)
		}
		pkgs[p.ImportPath] = p
	}
	paths := []string{}
	for path := range pkgs {
		paths = append(paths, path)
	}
	sort.Strings(paths)
	for len(order) < len(paths) {
		prev := len(order)
	next:
		for _, path := range paths {
			if checked[path] != nil {
				continue
			}
			p := pkgs[path]
			for _, dep := range p.Imports {
				if checked[dep] == nil {
					continue next
				}
			}
			p.info = types.Info{Defs: map[*ast.Ident]types.Object{}, Uses: map[*ast.Ident]types.Object{}, Types: map[ast.Expr]types.TypeAndValue{}}
			c := types.Config{Importer: checked}
			q, e := c.Check(path, fs, p.files, &p.info)
			must(e)
			checked[path] = q
			order = append(order, path)
			for _, id := range q.Scope().Names() {
				names[q.Scope().Lookup(id)] = fmt.Sprintf("g%d", len(names))
			}
			break
		}
		check(len(order) > prev, "dependency cycle or unresolved package")
	}
}
func (p *pkg) ref(x ast.Expr) types.Object {
	switch v := x.(type) {
	case *ast.Ident:
		return p.info.Uses[v]
	case *ast.SelectorExpr:
		return p.info.Uses[v.Sel]
	}
	fail(x)
	return nil
}
func id(o types.Object) string   { n := names[o]; check(n != "", "unknown symbol"); return n }
func callback(t types.Type) bool { return t.String() == "func() string" }
func (p *pkg) expr(x ast.Expr) string {
	switch v := x.(type) {
	case *ast.BasicLit:
		if v.Kind == token.STRING {
			s, e := strconv.Unquote(v.Value)
			must(e)
			return quote(s)
		}
	case *ast.BinaryExpr:
		if v.Op == token.ADD && p.info.TypeOf(x) == types.Typ[types.String] {
			return "(" + p.expr(v.X) + "+" + p.expr(v.Y) + ")"
		}
	case *ast.CallExpr:
		if o := p.ref(v.Fun); len(v.Args) == 0 && o != nil && (callback(o.Type()) || o.Type().String() == "func()") {
			return id(p.ref(v.Fun)) + "()"
		}
	case *ast.Ident, *ast.SelectorExpr:
		if o := p.ref(x); o != nil && (callback(o.Type()) || o.Type() == types.Typ[types.String]) {
			return id(p.ref(x))
		}
	}
	fail(x)
	return ""
}
func (p *pkg) body(f *ast.FuncDecl) string {
	if f.Recv != nil || f.Type.Params.NumFields() != 0 || f.Type.TypeParams != nil || f.Body == nil {
		fail(f)
	}
	res := p.info.Defs[f.Name].Type().(*types.Signature).Results()
	if res.Len() > 1 || res.Len() == 1 && (res.At(0).Type() != types.Typ[types.String] || res.At(0).Name() != "") {
		fail(f)
	}
	s := ""
	for _, st := range f.Body.List {
		switch a := st.(type) {
		case *ast.ExprStmt:
			s += p.expr(a.X)
		case *ast.ReturnStmt:
			if len(a.Results) != 1 {
				fail(a)
			}
			s += "return " + p.expr(a.Results[0])
		case *ast.AssignStmt:
			if len(a.Lhs) != 1 || len(a.Rhs) != 1 {
				fail(a)
			}
			o := p.ref(a.Lhs[0])
			if o.Pkg() != checked[p.ImportPath] {
				fail(a)
			}
			if a.Tok == token.ASSIGN && callback(o.Type()) {
				s += id(o) + "=" + p.expr(a.Rhs[0])
			} else if a.Tok == token.ADD_ASSIGN && o.Type() == types.Typ[types.String] {
				s += id(o) + "+=" + p.expr(a.Rhs[0])
			} else {
				fail(a)
			}
		default:
			fail(st)
		}
		s += ";"
	}
	return s
}
func (p *pkg) emit() {
	loc := func(pos token.Pos, why string) {
		z := fs.PositionFor(pos, false)
		p.reasons = append(p.reasons, fmt.Sprintf("%s/%s:%d %s", p.ImportPath, filepath.Base(z.Filename), z.Line, why))
	}
	for _, f := range p.files {
		for _, decl := range f.Decls {
			switch a := decl.(type) {
			case *ast.GenDecl:
				if a.Tok == token.IMPORT {
					continue
				}
				if a.Tok != token.VAR {
					fail(a)
				}
				for _, sp := range a.Specs {
					v := sp.(*ast.ValueSpec)
					if len(v.Names) != 1 {
						fail(v)
					}
					o := p.info.Defs[v.Names[0]]
					if callback(o.Type()) {
						p.code += "let " + id(o) + "=null;\n"
					} else if o.Type() != types.Typ[types.String] {
						fail(v)
					} else {
						p.code += "let " + id(o) + "=\"\";\n"
					}
					loc(v.Pos(), "global "+v.Names[0].Name)
				}
			case *ast.FuncDecl:
				body := p.body(a)
				if a.Name.Name == "init" {
					continue
				}
				p.code += "function " + id(p.info.Defs[a.Name]) + "(){" + body + "}\n"
			default:
				fail(decl)
			}
		}
	}
	for _, v := range p.info.InitOrder {
		check(len(v.Lhs) == 1, "tuple")
		p.init += id(v.Lhs[0]) + "=" + p.expr(v.Rhs) + ";\n"
	}
	for _, f := range p.files {
		for _, decl := range f.Decls {
			if a, ok := decl.(*ast.FuncDecl); ok && a.Name.Name == "init" {
				loc(a.Pos(), "init()")
				p.init += "(()=>{" + p.body(a) + "})();\n"
			}
		}
	}
}
func entry(n string) string {
	o := checked[root+"course"].Scope().Lookup(n)
	check(o != nil && o.Type().String() == "func() string", "missing entry "+n)
	return id(o)
}
func walk(path string, m map[string]bool) {
	if m[path] {
		return
	}
	m[path] = true
	for _, d := range pkgs[path].Imports {
		walk(d, m)
	}
}
func main() {
	mode, out := os.Args[1], os.Args[2]
	check(mode == "dfs" || mode == "packages" || mode == "bundle" || mode == "auto" || mode == "unsafe" || mode == "eligible" || mode == "leaf", "mode")
	load()
	for _, n := range order {
		pkgs[n].emit()
	}
	startup := startupCheck()
	page := pkgs[root+"course"]
	play := entry("Play")
	open := entry("Open")
	// Only a one-call wrapper may cross the async boundary.
	var target string
	for _, f := range page.files {
		for _, d := range f.Decls {
			a, ok := d.(*ast.FuncDecl)
			if !ok || a.Name.Name != "Play" || len(a.Body.List) != 1 {
				continue
			}
			if r, ok := a.Body.List[0].(*ast.ReturnStmt); ok {
				if c, ok := r.Results[0].(*ast.CallExpr); ok {
					target = page.ref(c.Fun).Pkg().Path()
				}
			}
		}
	}
	check(target != "" && target != page.ImportPath, "Play needs imported target")
	eager := map[string]bool{page.ImportPath: true}
	for _, dep := range page.Imports {
		if dep != target {
			walk(dep, eager)
		}
	}
	var blockers []string
	for _, f := range page.files {
		for _, d := range f.Decls {
			if a, ok := d.(*ast.FuncDecl); ok && a.Name.Name == "Play" {
				continue
			}
			ast.Inspect(d, func(n ast.Node) bool {
				if i, ok := n.(*ast.Ident); ok {
					if o := page.info.Uses[i]; o != nil && (o.Pkg() == checked[target] || o == checked[page.ImportPath].Scope().Lookup("Play")) {
						blockers = append(blockers, "eager use "+i.Name)
					}
				}
				return true
			})
		}
	}
	if eager[target] {
		blockers = append(blockers, "target reachable via eager imports")
	}
	lazy := []string{}
	for _, n := range order {
		if !eager[n] {
			lazy = append(lazy, n)
			blockers = append(blockers, pkgs[n].reasons...)
		}
	}
	// A reusable leaf may only take immutable declarations from the owner.
	// Never turn an ES live variable into a by-value argument.
	var args []string
	if mode == "leaf" && len(blockers) == 0 {
		seen := map[string]bool{}
		for _, path := range lazy {
			for _, obj := range pkgs[path].info.Uses {
				if obj.Pkg() == nil || !eager[obj.Pkg().Path()] {
					continue
				}
				switch obj.(type) {
				case *types.Func:
					seen[id(obj)] = true
				case *types.PkgName:
					continue
				default:
					blockers = append(blockers, "live binding "+obj.Pkg().Path()+"."+obj.Name())
				}
			}
		}
		for k := range seen {
			args = append(args, k)
		}
		sort.Strings(args)
		sort.Strings(blockers)
	}
	digestName := func(prefix, body string) string {
		return fmt.Sprintf("%s-%x.js", prefix, sha256.Sum256([]byte(body)))
	}
	split := mode != "packages" && mode != "dfs" && mode != "bundle" && (len(blockers) == 0 || mode == "unsafe")
	check(!split || len(lazy) > 0, "empty split")
	binding := func(call string) string {
		return "const btn=document.querySelector('button'), statusLine=document.querySelector('output');\nstatusLine.textContent=" + open + "();btn.onclick=async()=>{btn.disabled=true;try{statusLine.textContent=" + call + "}finally{btn.disabled=false}};btn.disabled=false;\n"
	}
	render := func(split bool) (string, string) {
		core, action, wrap := "", "", ""
		exports := []string{}
		for _, n := range order {
			p := pkgs[n]
			if split && !eager[n] {
				action += p.code + p.init
				continue
			}
			if split && p == page {
				for _, line := range strings.SplitAfter(p.code, "\n") {
					if strings.HasPrefix(line, "function "+play+"(") {
						wrap = line
					} else {
						core += line
					}
				}
			} else {
				core += p.code
			}
			core += p.init
			if split && p != page {
				for _, k := range checked[n].Scope().Names() {
					exports = append(exports, id(checked[n].Scope().Lookup(k)))
				}
			}
		}
		call := play + "()"
		if split && mode == "leaf" {
			params := strings.Join(args, ",")
			action = "export function run(" + params + "){\n" + action + wrap + "return " + play + "();}\n"
			call = "(await import('./" + digestName("action", action) + "')).run(" + params + ")"
		} else if split {
			list := strings.Join(exports, ",")
			core += "export {" + list + "};\n"
			action = "import {" + list + "} from './course.js';\n" + action + "export " + wrap
			call = "(await import('./action.js'))." + play + "()"
		}
		core += binding(call)
		return core, action
	}
	size := func(s string) int {
		var b bytes.Buffer
		w := gzip.NewWriter(&b)
		_, e := w.Write([]byte(s))
		must(e)
		must(w.Close())
		return b.Len()
	}
	bundle, _ := render(false)
	core, action := render(split)
	cost := map[string]int{"bundleJS": size(bundle)}
	if split {
		cost["splitJS"] = size(core)
		cost["actionJS"] = size(action)
		if (mode == "auto" || mode == "leaf") && size(core) >= size(bundle) {
			blockers = append(blockers, "no opening gzip savings")
			split = false
			core = bundle
		}
	}
	if _, err := os.Stat(out); !os.IsNotExist(err) {
		panic("use a fresh output path")
	}
	assets := map[string]any{}
	write := func(file, s, why string) {
		must(os.MkdirAll(filepath.Dir(filepath.Join(out, file)), 0755))
		must(os.WriteFile(filepath.Join(out, file), []byte(s), 0644))
		var b bytes.Buffer
		w := gzip.NewWriter(&b)
		_, e := w.Write([]byte(s))
		must(e)
		must(w.Close())
		must(os.WriteFile(filepath.Join(out, file+".gz"), b.Bytes(), 0644))
		assets[file] = map[string]any{"why": why, "sha256": fmt.Sprintf("%x", sha256.Sum256([]byte(s))), "decoded": len(s), "gzip": b.Len()}
	}
	if mode == "packages" || mode == "dfs" {
		// Preserve Go ordering by listing dependencies before the entry's own imports.
		// In dfs mode deliberately rely on ES module traversal instead.
		file := func(n string) string { return fmt.Sprintf("pkg-%x.js", sha256.Sum256([]byte(n))) }
		symbols := func(n string) string {
			var ids []string
			for _, k := range checked[n].Scope().Names() {
				ids = append(ids, id(checked[n].Scope().Lookup(k)))
			}
			return strings.Join(ids, ",")
		}
		for _, n := range order {
			p := pkgs[n]
			code := ""
			if p == page && mode == "packages" {
				for _, dep := range order {
					if dep != n {
						code += "import './" + file(dep) + "';\n"
					}
				}
			}
			for _, dep := range p.Imports {
				code += "import {" + symbols(dep) + "} from './" + file(dep) + "';\n"
			}
			code += p.code + p.init
			if p == page {
				core = code + binding(play+"()")
			} else {
				code += "export {" + symbols(n) + "};\n"
				write(file(n), code, "eager package "+n)
			}
		}
		cost = map[string]int{"bundleJS": size(bundle), "entryOnlyJS": size(core)}
	}
	coreFile, actionFile := "course.js", "action.js"
	if mode == "leaf" {
		coreFile = digestName("course", core)
		actionFile = digestName("action", action)
	}
	if split {
		write(actionFile, action, "Play → "+target)
	}
	write(coreFile, core, "course.Open + eager initialization + Play binding")
	write("course/1/index.html", `<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><title>Course 1</title><h1>Course 1</h1><output></output> <button disabled>Play</button><script type=module src="../../`+coreFile+`"></script>`, "direct course navigation")
	var effects []string
	for _, n := range order {
		if len(pkgs[n].reasons) > 0 {
			effects = append(effects, n)
		}
	}
	report, e := json.MarshalIndent(map[string]any{"startupCheck": startup, "effects": effects, "assets": assets, "gzipComparison": cost, "mode": mode, "split": split, "order": order, "candidate": lazy, "blockers": blockers}, "", "  ")
	must(e)
	must(os.WriteFile(filepath.Join(out, "report.json"), report, 0644))
}
