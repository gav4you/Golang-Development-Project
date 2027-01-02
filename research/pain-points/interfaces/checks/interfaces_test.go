package checks

import (
	"go/ast"
	"go/importer"
	"go/parser"
	"go/token"
	"go/types"
	"os"
	"strings"
	"testing"
)

// What the compiler refuses. The first one shows that it accepts what's right.
func TestWhatDoesNotCompile(t *testing.T) {
	for _, c := range []struct{ what, code, says string }{
		{"a type with all methods", `
			type store interface{ Get() string }
			type memory struct{}
			func (memory) Get() string { return "" }
			var _ store = memory{}`, ""},
		{"a new method breaks every type that has the others", `
			type store interface{ Get() string; Delete() }
			type memory struct{}
			func (memory) Get() string { return "" }
			var _ store = memory{}`, "missing method Delete"},
		{"a list of files isn't a list of readers", `
			var files []*os.File
			var readers []io.Reader = files`, "cannot use files"},
		{"a method that returns something more precise", `
			type opener interface{ Open() io.Reader }
			type disk struct{}
			func (disk) Open() *os.File { return nil }
			var _ opener = disk{}`, "wrong type for method Open"},
		{"a method with a type parameter, in a type", `
			type list struct{}
			func (list) Map[T any](f func() T) {}`, ""},
		{"a method with a type parameter, in an interface", `
			type mapper interface{ Map[T any](f func() T) }`, "interface method must have no type parameters"},
	} {
		got := compile(t, "package p\nimport (\"io\"; \"os\")\nvar _ io.Reader = os.Stdin\n"+c.code)
		t.Logf("%s: %s", c.what, got)
		if c.says == "" && got != "compiles" || !strings.Contains(got, c.says) {
			t.Errorf("not %q", c.says)
		}
	}
}

var std = importer.ForCompiler(token.NewFileSet(), "source", nil)

// compile checks a file as the compiler does and gives its first complaint.
func compile(t *testing.T, code string) string {
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "p.go", code, 0)
	if err == nil {
		conf := types.Config{Importer: std, GoVersion: "go1.27"}
		_, err = conf.Check("p", fset, []*ast.File{f}, nil)
	}
	if err != nil {
		return err.Error()
	}
	return "compiles"
}

type adder interface{ add(int) int }

type one struct{ sum int }

//go:noinline
func (o *one) add(n int) int { o.sum += n; return o.sum }

type two struct{ sum int }

//go:noinline
func (o *two) add(n int) int { o.sum += 2 * n; return o.sum }

var (
	direct = &one{}
	adders = []adder{&one{}, &two{}}
	sink   any
	number = 1000
)

func BenchmarkCallDirectly(b *testing.B) {
	for b.Loop() {
		direct.add(1)
	}
}

func BenchmarkCallThroughInterface(b *testing.B) {
	a := adders[len(os.Args)%2]
	for b.Loop() {
		a.add(1)
	}
}

func BenchmarkPutNumberIntoInterface(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		sink = number
	}
}
