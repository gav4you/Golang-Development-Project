package checks

import (
	"go/ast"
	"go/importer"
	"go/parser"
	"go/token"
	"go/types"
	"strings"
	"testing"
)

// What generic code can't say. The first two show that it accepts what's right.
func TestWhatDoesNotCompile(t *testing.T) {
	for _, c := range []struct{ what, code, says string }{
		{"a function for lists of anything", `
			func Map[T, R any](list []T, f func(T) R) []R {
				var out []R
				for _, v := range list { out = append(out, f(v)) }
				return out
			}`, ""},
		{"a method with a type parameter", `
			type List[T any] []T
			func (l List[T]) Map[R any](f func(T) R) []R { return nil }`, ""},
		{"the same method in an interface", `
			type mapper interface{ Map[R any](f func(int) R) []R }`, "interface method must have no type parameters"},
		{"one way for texts and another for the rest", `
			func Size[T any](v T) int {
				switch v := v.(type) {
				case string: return len(v)
				}
				return 1
			}`, "cannot use type switch on type parameter value"},
		{"a field that all allowed types have", `
			type point interface{ struct{ X, Y int } | struct{ X, Y, Z int } }
			func Left[T point](p T) int { return p.X }`, "p.X undefined"},
		{"a text or anything that can print itself", `
			type text interface{ string | fmt.Stringer }`, "contains methods"},
		{"nothing found", `
			func First[T any](list []T) T { return nil }`, "cannot use nil as T value"},
		{"are these two the same", `
			func Same[T any](a, b T) bool { return a == b }`, "incomparable types in type set"},
		{"the type that is clear from the left side", `
			func Empty[T any]() []T { return nil }
			var names []string = Empty()`, "cannot infer T"},
		{"a grid whose size the caller chooses", `
			type Grid[N int] [N][N]float64`, "invalid array length N"},
	} {
		got := compile("package p\nimport \"fmt\"\nvar _ = fmt.Sprint\n" + c.code)
		t.Logf("%s: %s", c.what, got)
		if c.says == "" && got != "compiles" || !strings.Contains(got, c.says) {
			t.Errorf("not %q", c.says)
		}
	}
}

var std = importer.ForCompiler(token.NewFileSet(), "source", nil)

// compile checks a file as the compiler does and gives its first complaint.
func compile(code string) string {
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

type number struct{ n int }

func (a *number) Less(b *number) bool { return a.n < b.n }

type lesser[T any] interface{ Less(T) bool }

func leastOf[T lesser[T]](list []T) T {
	least := list[0]
	for _, v := range list[1:] {
		if v.Less(least) {
			least = v
		}
	}
	return least
}

func leastNumber(list []*number) *number {
	least := list[0]
	for _, v := range list[1:] {
		if v.Less(least) {
			least = v
		}
	}
	return least
}

var (
	numbers = func() (l []*number) {
		for i := range 1000 {
			l = append(l, &number{(i * 7919) % 1000})
		}
		return
	}()
	least *number
)

// The least of 1,000, with the method known and through a type parameter.
func BenchmarkOwnType(b *testing.B) {
	for b.Loop() {
		least = leastNumber(numbers)
	}
}

func BenchmarkTypeParameter(b *testing.B) {
	for b.Loop() {
		least = leastOf(numbers)
	}
}
