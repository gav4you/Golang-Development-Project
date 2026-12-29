package checks

import (
	"go/ast"
	"go/importer"
	"go/parser"
	"go/token"
	"go/types"
	"testing"
)

// Each thing in the way that Go accepts, and in the shorter way that
// JavaScript, C#, Kotlin or Swift have.
func TestShortForms(t *testing.T) {
	for _, c := range []struct{ what, long, short string }{
		{"a function for one line",
			`func f(list []int) { slices.SortFunc(list, func(a, b int) int { return b - a }) }`,
			`func f(list []int) { slices.SortFunc(list, (a, b) => b - a) }`},
		{"the same, without its types",
			`func f(list []int) { slices.SortFunc(list, func(a, b int) int { return b - a }) }`,
			`func f(list []int) { slices.SortFunc(list, func(a, b) { return b - a }) }`},
		{"one of two values",
			`func f(n int) string { s := "many"; if n == 1 { s = "one" }; return s }`,
			`func f(n int) string { return if n == 1 { "one" } else { "many" } }`},
		{"a value for whoever gives none",
			`func open(name string, tries int) {}; func f() { open("a", 3) }`,
			`func open(name string, tries int = 3) {}; func f() { open("a") }`},
		{"an error handed on",
			`func f(name string) error { file, err := os.Open(name); if err != nil { return err }; return file.Close() }`,
			`func f(name string) error { file := os.Open(name)?; return file.Close() }`},
	} {
		long, short := compile(c.long), compile(c.short)
		t.Logf("%s: %s", c.what, short)
		if long != "compiles" || short == "compiles" {
			t.Errorf("long: %s, short: %s", long, short)
		}
	}
}

var std = importer.ForCompiler(token.NewFileSet(), "source", nil)

func compile(code string) string {
	const start = "package p\nimport (\"os\"; \"slices\")\nvar _, _ = os.Open, slices.Sort[[]int]\n"
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "p.go", start+code, 0)
	if err == nil {
		conf := types.Config{Importer: std, GoVersion: "go1.27"}
		_, err = conf.Check("p", fset, []*ast.File{f}, nil)
	}
	if err != nil {
		return err.Error()
	}
	return "compiles"
}
