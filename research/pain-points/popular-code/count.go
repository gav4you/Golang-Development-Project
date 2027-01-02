package main

import (
	"cmp"
	"fmt"
	"go/ast"
	"go/constant"
	"go/scanner"
	"go/token"
	"go/types"
	"io/fs"
	"os"
	"reflect"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode"
)

// count is what one project has. Each kind of thing has a name, and report.go
// says what the names mean.
type count struct {
	name  string
	n     map[string]int
	uses  map[string]bool // modules that it requires itself
	notes []string        // places to look at by hand

	fset  *token.FileSet
	info  *types.Info
	own   func(*types.Package) bool
	lines map[int]bool // of the current file: lines that check an error

	bodies map[*types.Func]*ast.BlockStmt // of the current package
}

func newCount(name string) *count {
	return &count{name: name, n: map[string]int{}, uses: map[string]bool{}}
}

// place counts something of a kind, and with -show lists where it is.
func (c *count) place(pos token.Pos, kind string) {
	c.n[kind]++
	if kind == *show {
		fmt.Fprintf(os.Stderr, "%s/%s\n", c.name, c.fset.Position(pos))
	}
}

func (c *count) note(n ast.Node, format string, args ...any) {
	c.notes = append(c.notes, fmt.Sprintf("%s: %s", c.fset.Position(n.Pos()), fmt.Sprintf(format, args...)))
}

// folder counts folders at the top of a project.
func (c *count) folder(name string) {
	switch name {
	case "cmd", "internal", "pkg", "src":
		c.n["folder "+name] = 1
	}
}

// dependencies reads go.mod and returns the module's own path.
func (c *count) dependencies(mod string) (module string) {
	block := "" // the word in front of an open "("
	for line := range strings.Lines(mod) {
		code, comment, _ := strings.Cut(line, "//")
		f := strings.Fields(code)
		switch {
		case len(f) == 0:
			continue
		case f[0] == ")":
			block = ""
			continue
		case len(f) > 1 && f[1] == "(":
			block = f[0]
			continue
		}
		word := block
		if word == "" {
			word, f = f[0], f[1:]
		}
		switch word {
		case "module":
			module = strings.Trim(f[0], `"`)
		case "require":
			c.n["all modules"]++
			if strings.TrimSpace(comment) == "indirect" {
				c.n["modules through others"]++
			} else {
				c.n["modules"]++
				c.uses[f[0]] = true
			}
		case "replace":
			c.n["replaced modules"]++
		}
	}
	return module
}

var otherFiles = []struct {
	what       string
	name, text *regexp.Regexp // text is nil if the name is enough
}{
	{"with TypeScript, Vue or Svelte", regexp.MustCompile(`\.(ts|tsx|vue|svelte)$`), nil},
	{"with Tailwind", regexp.MustCompile(`(^|/)package\.json$`), regexp.MustCompile(`"tailwindcss"`)},
	{"with a linter set up", regexp.MustCompile(`(^|/)\.golangci\.(ya?ml|toml|json)$`), nil},
	{"with a tool to build", regexp.MustCompile(`^(GNUm|M|m)akefile$|^[Tt]askfile\.ya?ml$|^\.?[Jj]ustfile$|^magefile\.go$|^\.?mise\.toml$`), nil},
	{"with make", regexp.MustCompile(`^(GNUm|M|m)akefile$`), nil},
	{"with Task", regexp.MustCompile(`^[Tt]askfile\.ya?ml$`), nil},
	{"with Mage", regexp.MustCompile(`^magefile\.go$`), nil},
	{"with just", regexp.MustCompile(`^\.?[Jj]ustfile$`), nil},
	{"with air", regexp.MustCompile(`(^|/)\.?air\.(toml|conf)$`), nil},
	{"with a container", containers, regexp.MustCompile(`(?mi)^\s*FROM\s`)},
	{"with an empty container", containers, regexp.MustCompile(`(?mi)^\s*FROM\s+(--platform=\S+\s+)?scratch\b`)},
	{"with a container from distroless", containers, regexp.MustCompile(`(?mi)^\s*FROM\s[^\n]*distroless`)},
	{"with a container from Alpine", containers, regexp.MustCompile(`(?mi)^\s*FROM\s+(--platform=\S+\s+)?\S*alpine`)},
	{"that add certificates or time zones to one", containers, regexp.MustCompile(`(?im)^[^#\n]*\bapk\s(?:[^\n]|\\\n)*\b(ca-certificates|tzdata)\b`)},
	{"that test with -race", scripts, regexp.MustCompile(`(?m)^[^#\n]*(go |gotestsum|FLAGS|flags|ARGS|args)[^#\n]* ?-race\b`)},
	{"that set a time limit for tests", scripts, regexp.MustCompile(`(?m)^[^#\n]*(go test|gotestsum|TEST)[^#\n]* -(test\.)?timeout\b`)},
	{"that switch C off", scripts, regexp.MustCompile(`CGO_ENABLED[=:] ?"?'?0`)},
}

var containers = regexp.MustCompile(`(?i)(^|/)[^/]*(docker|container)file[^/]*$`)

var scripts = regexp.MustCompile(`(^|/)([Mm]akefile[^/]*|[^/]*\.mk|[^/]*Dockerfile[^/]*|[^/]*\.(ya?ml|sh|ps1|bash)|[Jj]ustfile|build|[^/]*\.toml)$`)

// other looks at a file that isn't Go.
func (c *count) other(code fs.FS, file string, d fs.DirEntry) error {
	for _, o := range otherFiles {
		if c.n[o.what] > 0 && o.text != nil || !o.name.MatchString(file) {
			continue
		}
		if o.text != nil {
			if info, err := d.Info(); err != nil || info.Size() > 1<<20 {
				continue
			}
			text, err := fs.ReadFile(code, file)
			if err != nil {
				return err
			}
			if !o.text.Match(text) {
				continue
			}
		}
		c.n[o.what]++
	}
	return nil
}

// count adds one package.
func (c *count) count(g *goPackage, p *project) {
	c.fset, c.info = p.fset, g.info
	c.own = func(pkg *types.Package) bool { return pkg != nil && p.own(pkg.Path()) }
	for _, text := range g.made {
		c.n["generated files"]++
		c.n["generated lines"] += codeLines(text)
	}
	if len(g.files) == 0 {
		return
	}
	c.n["packages"]++
	c.bodies = map[*types.Func]*ast.BlockStmt{}
	for _, f := range g.files {
		for _, d := range f.Decls {
			if d, ok := d.(*ast.FuncDecl); ok && d.Body != nil {
				if f, ok := g.info.Defs[d.Name].(*types.Func); ok {
					c.bodies[f] = d.Body
				}
			}
		}
	}
	fmtHere := false
	names := declared(g.files)
	for i, f := range g.files {
		c.n["files"]++
		c.n["lines"] += codeLines(g.texts[i])
		c.n["go:generate lines"] += len(generates.FindAll(g.texts[i], -1))
		for _, spec := range f.Imports {
			switch path, _ := strconv.Unquote(spec.Path.Value); path {
			case "fmt":
				c.n["files with fmt"]++
				fmtHere = true
			case "encoding/json", "encoding/json/v2", "encoding/xml", "regexp", "text/template", "html/template", "database/sql", "reflect", "plugin", "os/exec", "net/http/pprof", "container/heap", "time/tzdata":
				c.n["files with "+path]++
			}
		}
		c.lines = map[int]bool{}
		ast.PreorderStack(f, nil, func(n ast.Node, stack []ast.Node) bool {
			c.node(n, stack)
			return true
		})
		c.n["lines that check an error"] += len(c.lines)
		c.wrongComments(f, names)
		if f.Name.Name != "main" && !strings.Contains("/"+g.path+"/", "/internal/") {
			c.comments(f)
		}
	}
	if fmtHere {
		c.n["packages with fmt"]++
	}
	c.packageLevel(g)
}

// codeLines counts lines that hold more than a comment.
func codeLines(text []byte) int {
	fset := token.NewFileSet()
	file := fset.AddFile("", -1, len(text))
	var s scanner.Scanner
	s.Init(file, text, nil, 0)
	lines, last := 0, 0
	for {
		pos, tok, lit := s.Scan()
		if tok == token.EOF {
			return lines
		}
		if tok == token.SEMICOLON && lit == "\n" {
			continue
		}
		first := file.Line(pos)
		end := first + strings.Count(lit, "\n")
		lines += end - max(first, last+1) + 1
		last = max(last, end)
	}
}

// body is that of the function in a call, if it stands in the same package.
func (c *count) body(call *ast.CallExpr) *ast.BlockStmt {
	if lit, ok := ast.Unparen(call.Fun).(*ast.FuncLit); ok {
		return lit.Body
	}
	if f := c.function(call); f != nil {
		return c.bodies[f.Origin()]
	}
	return nil
}

var catching = regexp.MustCompile(`(?i)recover|crash|panic`)

// catches says whether a function defers something that calls recover. Of a
// function from elsewhere, only the name can say so.
func (c *count) catches(body *ast.BlockStmt) bool {
	return slices.ContainsFunc(body.List, func(s ast.Stmt) bool {
		d, ok := s.(*ast.DeferStmt)
		if !ok {
			return false
		}
		if b := c.body(d.Call); b != nil {
			found := false
			ast.Inspect(b, func(n ast.Node) bool {
				call, ok := n.(*ast.CallExpr)
				found = found || ok && c.builtin(call) == "recover"
				return !found
			})
			return found
		}
		switch f := ast.Unparen(d.Call.Fun).(type) {
		case *ast.Ident:
			return catching.MatchString(f.Name)
		case *ast.SelectorExpr:
			return catching.MatchString(f.Sel.Name)
		}
		return false
	})
}

// builtin is the name of a function that is a part of the language.
func (c *count) builtin(call *ast.CallExpr) string {
	if id, ok := ast.Unparen(call.Fun).(*ast.Ident); ok {
		if b, ok := c.info.Uses[id].(*types.Builtin); ok {
			return b.Name()
		}
	}
	return ""
}

var generates = regexp.MustCompile(`(?m)^//go:generate `)

// takesContext says whether one of the arguments is a context.Context.
func (c *count) takesContext(f *ast.FuncType) bool {
	return slices.ContainsFunc(f.Params.List, func(p *ast.Field) bool { return isContext(c.info.TypeOf(p.Type)) })
}

// contexts looks for work that goes on when the caller has given up: a function
// that has a context, and begins a new one or sleeps anyway.
func (c *count) contexts(call *ast.CallExpr, stack []ast.Node) {
	f := c.function(call)
	if f == nil || f.Pkg() == nil {
		return
	}
	what := ""
	switch f.Pkg().Path() + "." + f.Name() {
	case "context.Background", "context.TODO":
		what = "new contexts"
	case "time.Sleep":
		what = "sleeps"
	default:
		return
	}
	c.n[what]++
	has := false
	for _, s := range stack {
		switch s := s.(type) {
		case *ast.FuncDecl:
			has = has || c.takesContext(s.Type)
		case *ast.FuncLit:
			has = has || c.takesContext(s.Type)
		case *ast.IfStmt:
			cond, ok := s.Cond.(*ast.BinaryExpr)
			if ok && cond.Op == token.EQL && c.isNil(cond.Y) && isContext(c.info.TypeOf(cond.X)) {
				return // for callers who gave none
			}
		}
	}
	if has {
		c.place(call.Pos(), what+" in a function that has a context")
	}
}

func isContext(t types.Type) bool { return t != nil && t.String() == "context.Context" }

var errorType = types.Universe.Lookup("error").Type()

func (c *count) isError(e ast.Expr) bool {
	t := c.info.TypeOf(e)
	if t == nil || t == types.Typ[types.Invalid] {
		name := ""
		switch e := e.(type) {
		case *ast.Ident:
			name = e.Name
		case *ast.SelectorExpr:
			name = e.Sel.Name
		}
		return strings.HasPrefix(strings.ToLower(name), "err") || strings.HasSuffix(name, "Err")
	}
	return types.Identical(t, errorType)
}

func (c *count) isNil(e ast.Expr) bool {
	id, ok := e.(*ast.Ident)
	return ok && id.Name == "nil"
}

func (c *count) node(n ast.Node, stack []ast.Node) {
	var parent ast.Node
	if len(stack) > 0 {
		parent = stack[len(stack)-1]
	}
	switch n := n.(type) {
	case *ast.FuncDecl:
		c.n["functions"]++
		if n.Type.TypeParams != nil {
			c.n["generic functions"]++
		}
		if c.takesContext(n.Type) {
			c.n["functions with a context"]++
		}
		if r := n.Type.Results; r != nil {
			if t := c.info.TypeOf(r.List[len(r.List)-1].Type); t != nil && types.Identical(t, errorType) {
				c.n["functions with an error"]++
			}
		}
	case *ast.FuncLit:
		c.n["function literals"]++
		if len(n.Body.List) == 1 {
			if _, ok := n.Body.List[0].(*ast.ReturnStmt); ok {
				c.n["function literals that only return"]++
			}
		}
	case *ast.GoStmt:
		c.n["goroutines started"]++
		if body := c.body(n.Call); body == nil {
			c.n["goroutines started with a function from elsewhere"]++
		} else if c.catches(body) {
			c.n["goroutines started that catch a panic"]++
		}
	case *ast.SendStmt:
		c.send(n, stack)
	case *ast.IfStmt:
		c.ifError(n)
	case *ast.BinaryExpr:
		if (n.Op == token.EQL || n.Op == token.NEQ) && c.isNil(n.Y) && !c.isError(n.X) {
			c.n["checks for nil"]++
		}
	case *ast.ExprStmt:
		if call, ok := n.X.(*ast.CallExpr); ok {
			c.dropped(call, "")
		}
	case *ast.DeferStmt:
		c.dropped(n.Call, "deferred ")
	case *ast.AssignStmt:
		c.blank(n)
		for i, left := range n.Lhs {
			if sel, ok := left.(*ast.SelectorExpr); ok {
				if x, ok := sel.X.(*ast.Ident); ok {
					if _, ok := c.info.Uses[x].(*types.PkgName); ok {
						c.n["variables of other packages changed"]++
					}
				}
			}
			if len(n.Lhs) != len(n.Rhs) {
				continue
			}
			if call, ok := n.Rhs[i].(*ast.CallExpr); ok && len(call.Args) > 1 && types.ExprString(call.Fun) == "append" && !call.Ellipsis.IsValid() {
				if from, to := types.ExprString(call.Args[0]), types.ExprString(left); from != to && isVariable(call.Args[0]) {
					c.n["appends that go to another variable"]++
				}
			}
		}
	case *ast.CallExpr:
		c.call(n)
		c.contexts(n, stack)
		switch c.builtin(n) {
		case "panic":
			c.n["calls of panic"]++
		case "recover":
			c.n["calls of recover"]++
		}
	case *ast.TypeAssertExpr:
		if n.Type != nil {
			c.n["type assertions"]++
			if a, ok := parent.(*ast.AssignStmt); ok && len(a.Lhs) == 2 && len(a.Rhs) == 1 {
				return
			}
			if v, ok := parent.(*ast.ValueSpec); ok && len(v.Names) == 2 && len(v.Values) == 1 {
				return
			}
			c.n["type assertions that can panic"]++
		}
	case *ast.TypeSwitchStmt:
		c.n["type switches"]++
		if !hasDefault(n.Body) {
			c.n["type switches without default"]++
		}
	case *ast.SwitchStmt:
		c.enumSwitch(n)
	case *ast.TypeSpec:
		if _, ok := n.Type.(*ast.InterfaceType); ok {
			c.interfaceType(n)
		}
	case *ast.ValueSpec:
		if n.Type != nil && len(n.Names) == 1 && n.Names[0].Name == "_" && len(n.Values) == 1 {
			if t := c.info.TypeOf(n.Type); t != nil && types.IsInterface(t) {
				c.n["interfaces promised by hand"]++
			}
		}
	case *ast.StructType:
		c.fields(n)
	case *ast.ReturnStmt:
		c.pointerAsError(n, stack)
	case *ast.MapType:
		switch t := c.info.TypeOf(n.Value).(type) {
		case *types.Basic:
			if t.Kind() == types.Bool {
				c.n["sets made of maps"]++
			}
		case *types.Struct:
			if t.NumFields() == 0 {
				c.n["sets made of maps"]++
			}
		}
	case *ast.CompositeLit:
		if t := c.info.TypeOf(n); t != nil && t.String() == "sync.Pool" {
			c.n["memory pools"]++
		}
		if t := c.info.TypeOf(n); t != nil && t.String() == "net/http.Client" {
			c.n["HTTP clients made"]++
			if !slices.ContainsFunc(n.Elts, func(e ast.Expr) bool {
				kv, ok := e.(*ast.KeyValueExpr)
				return ok && kv.Key.(*ast.Ident).Name == "Timeout"
			}) {
				c.n["HTTP clients made without a time limit"]++
			}
		}
		if t := c.info.TypeOf(n); t != nil && t.String() == "net/http.Server" {
			c.n["HTTP servers made"]++
			if !slices.ContainsFunc(n.Elts, func(e ast.Expr) bool {
				kv, ok := e.(*ast.KeyValueExpr)
				return ok && (kv.Key.(*ast.Ident).Name == "ReadHeaderTimeout" || kv.Key.(*ast.Ident).Name == "ReadTimeout")
			}) {
				c.place(n.Pos(), "HTTP servers made without a time limit")
			}
		}
	}
}

func isVariable(e ast.Expr) bool {
	switch e := e.(type) {
	case *ast.Ident:
		return e.Name != "nil"
	case *ast.SelectorExpr:
		return isVariable(e.X)
	}
	return false
}

// pointerAsError looks for "return p" where p is a pointer variable and the
// function promises an error. If p is nil, the caller still gets an error.
func (c *count) pointerAsError(n *ast.ReturnStmt, stack []ast.Node) {
	if len(n.Results) == 0 {
		return
	}
	last := n.Results[len(n.Results)-1]
	if !isVariable(last) {
		return
	}
	if _, ok := c.info.TypeOf(last).(*types.Pointer); !ok {
		return
	}
	for _, s := range slices.Backward(stack) {
		var results *ast.FieldList
		switch f := s.(type) {
		case *ast.FuncDecl:
			results = f.Type.Results
		case *ast.FuncLit:
			results = f.Type.Results
		default:
			continue
		}
		if t := c.info.TypeOf(results.List[len(results.List)-1].Type); t != nil && types.Identical(t, errorType) {
			c.place(n.Pos(), "pointers returned as an error")
		}
		return
	}
}

// ifError counts "if err != nil" and what is done about it.
func (c *count) ifError(n *ast.IfStmt) {
	cond, ok := n.Cond.(*ast.BinaryExpr)
	if !ok || cond.Op != token.NEQ || !c.isNil(cond.Y) || !c.isError(cond.X) {
		return
	}
	c.n["error checks"]++
	for line := c.fset.Position(n.Pos()).Line; line <= c.fset.Position(n.Body.End()).Line; line++ {
		c.lines[line] = true
	}
	if len(n.Body.List) != 1 {
		return
	}
	ret, ok := n.Body.List[0].(*ast.ReturnStmt)
	if !ok || len(ret.Results) == 0 {
		return
	}
	last, checked := ret.Results[len(ret.Results)-1], types.ExprString(cond.X)
	if types.ExprString(last) == checked {
		c.n["errors handed on as they are"]++
	} else if call, ok := last.(*ast.CallExpr); ok && slices.ContainsFunc(call.Args, func(a ast.Expr) bool { return strings.Contains(types.ExprString(a), checked) }) {
		c.n["errors handed on with a note"]++
	}
}

// returnsError says whether the last result of a call is an error.
func (c *count) returnsError(call *ast.CallExpr) bool {
	switch t := c.info.TypeOf(call).(type) {
	case nil:
		return false
	case *types.Tuple:
		return t.Len() > 0 && types.Identical(t.At(t.Len()-1).Type(), errorType)
	default:
		return types.Identical(t, errorType)
	}
}

// dropped counts calls whose error nobody looks at.
func (c *count) dropped(call *ast.CallExpr, how string) {
	if !c.returnsError(call) {
		return
	}
	c.n["errors dropped"]++
	name := ""
	if f := c.function(call); f != nil {
		name = f.Name()
		if f.Pkg() != nil && f.Pkg().Path() == "fmt" {
			c.n["errors dropped, printing"]++
			return
		}
		// These two never return one, says their documentation.
		if r := f.Signature().Recv(); r != nil && (strings.HasSuffix(r.Type().String(), "strings.Builder") || strings.HasSuffix(r.Type().String(), "bytes.Buffer")) {
			c.n["errors dropped, that never come"]++
			return
		}
	}
	if name == "Close" {
		c.n["errors dropped, "+how+"Close"]++
		return
	}
	c.n["errors dropped, others"]++
}

// blank counts errors that are left out with a "_".
func (c *count) blank(n *ast.AssignStmt) {
	is := func(e ast.Expr) bool { id, ok := e.(*ast.Ident); return ok && id.Name == "_" }
	if len(n.Rhs) != 1 || !is(n.Lhs[len(n.Lhs)-1]) {
		return
	}
	if call, ok := n.Rhs[0].(*ast.CallExpr); ok && c.returnsError(call) {
		c.n["errors left out with _"]++
	}
}

func (c *count) function(call *ast.CallExpr) *types.Func {
	fun := ast.Unparen(call.Fun)
	if i, ok := fun.(*ast.IndexExpr); ok {
		fun = i.X
	}
	switch fun := fun.(type) {
	case *ast.Ident:
		f, _ := c.info.Uses[fun].(*types.Func)
		return f
	case *ast.SelectorExpr:
		f, _ := c.info.Uses[fun.Sel].(*types.Func)
		return f
	}
	return nil
}

func (c *count) call(n *ast.CallExpr) {
	if tv, ok := c.info.Types[n.Fun]; ok && tv.IsType() && len(n.Args) == 1 {
		c.conversion(n, tv.Type)
		return
	}
	f := c.function(n)
	if f == nil || f.Pkg() == nil {
		return
	}
	switch f.Pkg().Path() {
	case "fmt":
		if f.Signature().Recv() == nil {
			c.fmtCall(n, f.Name())
		}
	case "net/http":
		switch f.Name() {
		case "Get", "Head", "Post", "PostForm":
			if f.Signature().Recv() == nil {
				c.n["web requests without a time limit"]++
			}
		case "ListenAndServe", "ListenAndServeTLS", "Serve", "ServeTLS":
			if f.Signature().Recv() == nil {
				c.place(n.Pos(), "HTTP servers started in the short way")
			}
		}
	case "time":
		if f.Name() == "LoadLocation" {
			c.n["time zones loaded by name"]++
		}
		c.timeCall(n, f)
	case "database/sql":
		if f.Name() == "Scan" && f.Signature().Recv() != nil {
			c.n["rows read by hand"]++
			c.n["columns read by hand"] += len(n.Args)
		}
	case "runtime":
		if f.Name() == "GC" {
			c.n["garbage collector started by hand"]++
		}
	case "runtime/debug":
		switch f.Name() {
		case "SetGCPercent", "SetMemoryLimit":
			c.n["garbage collector set by hand"]++
		case "FreeOSMemory":
			c.n["garbage collector started by hand"]++
		}
	case "net", "net/netip":
		if f.Name() == "IsPrivate" {
			c.n["checks for a private address"]++
		}
	case "regexp":
		if strings.HasPrefix(f.Name(), "MustCompile") || strings.HasPrefix(f.Name(), "Compile") {
			c.n["patterns"]++
			if len(n.Args) > 0 && c.info.Types[n.Args[0]].Value == nil {
				c.n["patterns made at run time"]++
			}
		}
	}
}

// formatAt says which argument of a function in fmt is the format.
var formatAt = map[string]int{"Printf": 0, "Sprintf": 0, "Errorf": 0, "Fprintf": 1, "Appendf": 1}

var verb = regexp.MustCompile(`%(%|([-+# 0]*)(\*|[0-9]+)?(\.(\*|[0-9]*))?(\[[0-9]+\])?([a-zA-Z]))`)

func (c *count) fmtCall(n *ast.CallExpr, name string) {
	c.n["calls of fmt"]++
	c.n["fmt."+name]++
	at, ok := formatAt[name]
	if !ok || at >= len(n.Args) {
		return
	}
	c.n["formats"]++
	value := c.info.Types[n.Args[at]].Value
	if value == nil || value.Kind() != constant.String {
		c.n["formats made at run time"]++
		return
	}
	plain, some := true, false
	for _, m := range verb.FindAllStringSubmatch(constant.StringVal(value), -1) {
		if m[1] == "%" {
			continue
		}
		some = true
		c.n["verbs"]++
		letter := m[7]
		if m[2]+m[3]+m[4]+m[6] != "" {
			c.n["verbs with a flag, width or index"]++
			plain = false
			if letter == "v" && (m[2] == "+" || m[2] == "#") {
				letter = m[2] + letter
			}
		}
		c.n["%"+letter]++
		if !strings.Contains("sdvqw", letter) {
			plain = false
		}
	}
	switch {
	case !some:
		c.n["formats without a verb"]++
	case plain:
		c.n["formats with only plain %s %d %v %q %w"]++
	}
}

// conversion counts conversions between whole numbers that can change the number.
func (c *count) conversion(n *ast.CallExpr, to types.Type) {
	target, ok := to.Underlying().(*types.Basic)
	arg := c.info.Types[n.Args[0]]
	if !ok || target.Info()&types.IsInteger == 0 || arg.Type == nil || arg.Value != nil {
		return
	}
	from, ok := arg.Type.Underlying().(*types.Basic)
	if !ok || from.Info()&types.IsInteger == 0 {
		return
	}
	a, b := intSize[from.Kind()], intSize[target.Kind()]
	signed := func(t *types.Basic) bool { return t.Info()&types.IsUnsigned == 0 }
	if b < a || b == a && signed(from) != signed(target) || signed(from) && !signed(target) {
		c.n["conversions that can change a number"]++
	}
}

var intSize = map[types.BasicKind]int{
	types.Int: 8, types.Int8: 1, types.Int16: 2, types.Int32: 4, types.Int64: 8,
	types.Uint: 8, types.Uint8: 1, types.Uint16: 2, types.Uint32: 4, types.Uint64: 8, types.Uintptr: 8,
}

var strangeLayout = regexp.MustCompile(`(?i)yy|dd|mm|hh|ss|2006[-/.]02[-/.]01|2006-01-02 03:04:05$|15:04 ?PM`)

func (c *count) timeCall(n *ast.CallExpr, f *types.Func) {
	arg := -1
	switch f.Name() {
	case "Sleep", "After", "NewTimer", "NewTicker", "Tick", "AfterFunc":
		if v := c.info.Types[n.Args[0]].Value; v != nil {
			if d, ok := constant.Int64Val(v); ok && d > 0 && d < 1000 {
				c.n["waits of less than a microsecond"]++
				c.note(n, "%s", types.ExprString(n))
			}
		}
	case "Parse", "ParseInLocation", "Format":
		arg = 0
	case "AppendFormat":
		arg = 1
	case "Add":
		if v := c.info.Types[n.Args[0]].Value; v != nil && f.Signature().Recv() != nil {
			if d, ok := constant.Int64Val(v); ok && d != 0 && d%(24*int64(time.Hour)) == 0 {
				c.n["days added as 24 hours"]++
			}
		}
	}
	if arg < 0 || arg >= len(n.Args) {
		return
	}
	c.n["time layouts"]++
	v := c.info.Types[n.Args[arg]].Value
	if v != nil && v.Kind() == constant.String && strangeLayout.MatchString(constant.StringVal(v)) {
		c.n["time layouts that look wrong"]++
		c.note(n, "%s", types.ExprString(n))
	}
}

func hasDefault(body *ast.BlockStmt) bool {
	return slices.ContainsFunc(body.List, func(s ast.Stmt) bool {
		c, ok := s.(*ast.CaseClause)
		return ok && c.List == nil
	})
}

// enumSwitch looks at switches over a type of the project with a fixed set of
// named values.
func (c *count) enumSwitch(n *ast.SwitchStmt) {
	if n.Tag == nil {
		return
	}
	named, ok := c.info.TypeOf(n.Tag).(*types.Named)
	if !ok || !c.own(named.Obj().Pkg()) {
		return
	}
	values := enumValues(named)
	if len(values) < 2 {
		return
	}
	c.n["switches over an enum"]++
	if hasDefault(n.Body) {
		c.n["switches over an enum, with default"]++
		return
	}
	for _, s := range n.Body.List {
		for _, e := range s.(*ast.CaseClause).List {
			if v := c.info.Types[e].Value; v != nil {
				delete(values, v.ExactString())
			}
		}
	}
	if len(values) == 0 {
		c.n["switches over an enum, complete"]++
	} else {
		c.n["switches over an enum, not complete and without default"]++
	}
}

// enumValues gives the different values that a package has constants for.
func enumValues(t *types.Named) map[string]string {
	if _, ok := t.Underlying().(*types.Basic); !ok {
		return nil
	}
	values := map[string]string{}
	scope := t.Obj().Pkg().Scope()
	for _, name := range scope.Names() {
		if k, ok := scope.Lookup(name).(*types.Const); ok && types.Identical(k.Type(), t) {
			values[k.Val().ExactString()] = name
		}
	}
	return values
}

func (c *count) interfaceType(n *ast.TypeSpec) {
	obj := c.info.Defs[n.Name]
	if obj == nil {
		return
	}
	t, ok := obj.Type().Underlying().(*types.Interface)
	if !ok || !t.IsMethodSet() {
		return // a constraint for generic code
	}
	c.n["interfaces"]++
	switch m := t.NumMethods(); {
	case m <= 1:
		c.n["interfaces with one method"]++
	case m <= 3:
		c.n["interfaces with two or three methods"]++
	case m <= 9:
		c.n["interfaces with four to nine methods"]++
	default:
		c.n["interfaces with ten or more methods"]++
	}
}

var (
	money       = regexp.MustCompile(`(?i)(price|amount|cost|balance|fee|revenue|salary)s?$`)
	jsonOptions = map[string]bool{"": true, "omitempty": true, "omitzero": true, "string": true, "inline": true, "embed": true, "unknown": true}
)

func (c *count) fields(n *ast.StructType) {
	for _, f := range n.Fields.List {
		t := c.info.TypeOf(f.Type)
		if b, ok := t.(*types.Basic); ok && b.Info()&types.IsFloat != 0 {
			for _, name := range f.Names {
				if money.MatchString(name.Name) {
					c.n["money in a float"]++
				}
			}
		}
		if f.Tag == nil {
			continue
		}
		c.n["struct tags"]++
		tag, err := strconv.Unquote(f.Tag.Value)
		if err != nil {
			continue
		}
		if !wellFormed(tag) {
			c.n["struct tags with a mistake"]++
			c.note(f, "tag %s", f.Tag.Value)
			continue
		}
		if value, ok := reflect.StructTag(tag).Lookup("json"); ok {
			_, options, _ := strings.Cut(value, ",")
			for option := range strings.SplitSeq(options, ",") {
				if !jsonOptions[option] && !strings.HasPrefix(option, "format:") && !strings.HasPrefix(option, "case:") {
					c.n["struct tags with a mistake"]++
					c.note(f, "tag %s", f.Tag.Value)
					break
				}
			}
		}
	}
}

// wellFormed says whether a tag has the form key:"value" key:"value".
func wellFormed(tag string) bool {
	for tag != "" {
		tag = strings.TrimLeft(tag, " ")
		if tag == "" {
			return true
		}
		i := strings.IndexFunc(tag, func(r rune) bool { return r == ':' || r == '"' || unicode.IsSpace(r) || unicode.IsControl(r) })
		if i <= 0 || tag[i] != ':' || i+1 >= len(tag) || tag[i+1] != '"' {
			return false
		}
		quoted, err := strconv.QuotedPrefix(tag[i+1:])
		if err != nil {
			return false
		}
		tag = tag[i+1+len(quoted):]
		if tag != "" && tag[0] != ' ' {
			return false
		}
	}
	return true
}

// comments counts exported functions and types without a word about them.
func (c *count) comments(f *ast.File) {
	add := func(name *ast.Ident, docs ...*ast.CommentGroup) {
		if !name.IsExported() {
			return
		}
		c.n["exported names"]++
		if !slices.ContainsFunc(docs, func(d *ast.CommentGroup) bool { return strings.TrimSpace(d.Text()) != "" }) {
			c.n["exported names without a comment"]++
		}
	}
	for _, d := range f.Decls {
		switch d := d.(type) {
		case *ast.FuncDecl:
			if d.Recv == nil || ast.IsExported(receiver(d)) {
				add(d.Name, d.Doc)
			}
		case *ast.GenDecl:
			for _, s := range d.Specs {
				if t, ok := s.(*ast.TypeSpec); ok {
					add(t.Name, d.Doc, t.Doc, t.Comment)
				}
			}
		}
	}
}

// wrongComments counts comments above a function or a type that begin with the
// name of another one, as after copying it.
func (c *count) wrongComments(f *ast.File, names map[string]bool) {
	add := func(name *ast.Ident, receiver string, doc *ast.CommentGroup) {
		text := strings.TrimSpace(doc.Text())
		if text == "" {
			return
		}
		c.n["functions and types with a comment"]++
		first, _, _ := strings.Cut(text, " ")
		first = strings.Trim(first, "`*:,.;()[]")
		if names[first] && first != receiver && aboutAnother(name.Name, first) {
			c.place(name.Pos(), "comments that begin with another name")
		}
	}
	for _, d := range f.Decls {
		switch d := d.(type) {
		case *ast.FuncDecl:
			if d.Recv == nil {
				add(d.Name, "", d.Doc)
			} else {
				add(d.Name, receiver(d), d.Doc)
			}
		case *ast.GenDecl:
			for _, s := range d.Specs {
				if t, ok := s.(*ast.TypeSpec); ok {
					doc := t.Doc
					if doc == nil && len(d.Specs) == 1 {
						doc = d.Doc
					}
					add(t.Name, "", doc)
				}
			}
		}
	}
}

// inCode finds names that can't be a word of a sentence, as "Client" can.
var inCode = regexp.MustCompile(`[a-z0-9][A-Z]`)

// aboutAnother says whether a comment that begins with other isn't about name.
// "HTTPClient returns" above NewHTTPClient is.
func aboutAnother(name, other string) bool {
	a, b := strings.ToLower(name), strings.ToLower(other)
	return inCode.MatchString(other) && !strings.Contains(a, b) && !strings.Contains(b, a)
}

// declared has the names of all functions, methods and types.
func declared(files []*ast.File) map[string]bool {
	names := map[string]bool{}
	for _, f := range files {
		for _, d := range f.Decls {
			switch d := d.(type) {
			case *ast.FuncDecl:
				names[d.Name.Name] = true
			case *ast.GenDecl:
				for _, s := range d.Specs {
					if t, ok := s.(*ast.TypeSpec); ok {
						names[t.Name.Name] = true
					}
				}
			}
		}
	}
	return names
}

func receiver(d *ast.FuncDecl) string {
	t := d.Recv.List[0].Type
	for {
		switch x := t.(type) {
		case *ast.StarExpr:
			t = x.X
		case *ast.IndexExpr:
			t = x.X
		case *ast.IndexListExpr:
			t = x.X
		case *ast.ParenExpr:
			t = x.X
		case *ast.Ident:
			return x.Name
		default:
			return ""
		}
	}
}

// packageLevel counts what other packages can see or change.
func (c *count) packageLevel(g *goPackage) {
	written := func(pos token.Pos) bool {
		return slices.ContainsFunc(g.files, func(f *ast.File) bool { return f.FileStart <= pos && pos < f.FileEnd })
	}
	scope := g.types.Scope()
	for _, name := range scope.Names() {
		obj := scope.Lookup(name)
		if !written(obj.Pos()) {
			continue
		}
		switch obj := obj.(type) {
		case *types.Var:
			if obj.Exported() {
				c.n["exported variables"]++
				if types.Identical(obj.Type(), errorType) {
					c.n["exported variables that hold an error"]++
				}
			}
		case *types.TypeName:
			named, ok := obj.Type().(*types.Named)
			if !ok || obj.IsAlias() {
				continue
			}
			if len(enumValues(named)) >= 2 {
				c.n["enums"]++
			}
			c.writer(named)
		}
	}
}

// writer counts wrappers around an http.ResponseWriter, and those that hide
// from a handler that the one inside can send at once.
func (c *count) writer(named *types.Named) {
	t, ok := named.Underlying().(*types.Struct)
	if !ok {
		return
	}
	for f := range t.Fields() {
		if !f.Embedded() || f.Type().String() != "net/http.ResponseWriter" {
			continue
		}
		c.n["wrappers of a ResponseWriter"]++
		has := func(name string) bool {
			m, _, _ := types.LookupFieldOrMethod(types.NewPointer(named), true, named.Obj().Pkg(), name)
			return m != nil
		}
		if !has("Flush") && !has("Unwrap") {
			c.n["wrappers of a ResponseWriter that can't flush"]++
		}
	}
}

// sorted gives the names of a map, those with the highest numbers first.
func sorted(m map[string]int) []string {
	var names []string
	for name := range m {
		names = append(names, name)
	}
	slices.SortFunc(names, func(a, b string) int { return cmp.Or(m[b]-m[a], strings.Compare(a, b)) })
	return names
}
