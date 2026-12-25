package main

import (
	"container/heap"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
)

// A program is a list of packages. In its text, "middle!: zz" is a package that imports zz, and the
// exclamation mark says that it has start-up code of its own.
type program struct{ name, text string }

// The first six are the ones that the archived kit D13-002F made predictions for, without the parts
// that don't matter for the order. "library" shows that Go's own packages count, too.
var small = []program{
	{"order", "main: alpha middle; alpha: zeta; middle!; zeta!"},
	{"empty", "main: alpha middle; alpha: zeta; middle!: zz; zeta!; zz"},
	{"retained", "main: alpha middle; alpha: zeta; middle!: zz; zeta!; zz!"},
	{"hyphen", "main: alpha middle; alpha: middle-x; middle!; middle-x!"},
	{"dot", "main: alpha middle; alpha: middle.x; middle!; middle.x!"},
	{"suffix", "main: alpha middle; alpha: middlex; middle!; middlex!"},
	{"library", "main: one two; one!: time; two!"},
}

// Nobody looked at these while thinking about the rules.
var large = []program{random(1), random(2), random(3), random(4), random(5)}

// random makes a program of 200 packages. Their names contain the characters that sort differently
// as an import path and as a name in the linker.
func random(number uint64) program {
	state := number
	roll := func(n uint64) uint64 {
		state = state*6364136223846793005 + 1442695040888963407
		return state >> 33 % n
	}
	const count = 200
	parts := []string{"a", "b", "ab", "a-b", "a.b", "a_b", "m", "m-1", "m.1", "m1", "z", "z-z"}
	var names []string
	for len(names) < count {
		name := parts[roll(12)]
		for range roll(3) {
			name += []string{"/", "-", ".", ""}[roll(4)] + parts[roll(12)]
		}
		if !slices.Contains(names, name) {
			names = append(names, name)
		}
	}
	var b strings.Builder
	b.WriteString("main: " + strings.Join(names, " "))
	for i, name := range names {
		b.WriteString("; " + name)
		if roll(3) == 0 {
			b.WriteString("!")
		}
		b.WriteString(":")
		// Only later packages, so that there is no cycle.
		for _, other := range names[i+1:] {
			if roll(40) == 0 {
				b.WriteString(" " + other)
			}
		}
	}
	return program{fmt.Sprint("random ", number), b.String()}
}

const module = "example.test/"

// write makes a module of the program. Each package with start-up code notes that it started.
func (p program) write(dir string) error {
	files := map[string]string{
		"go.mod":       "module example.test\n\ngo 1.21\n",
		"note/note.go": "package note\n\nvar Order []string\n",
	}
	for part := range strings.SplitSeq(p.text, "; ") {
		name, imports, _ := strings.Cut(part, ":")
		name, starts := strings.CutSuffix(name, "!")
		var b strings.Builder
		if name == "main" {
			b.WriteString("package main\n\nimport (\n\t\"fmt\"\n\t\"example.test/note\"\n")
		} else {
			b.WriteString("package p\n\nimport (\n")
			if starts {
				b.WriteString("\t\"example.test/note\"\n")
			}
		}
		for i := range strings.FieldsSeq(imports) {
			if i != "time" {
				i = module + i
			}
			fmt.Fprintf(&b, "\t_ %q\n", i)
		}
		b.WriteString(")\n")
		file := name + "/p.go"
		if name == "main" {
			file = "main.go"
			b.WriteString("\nfunc main() {\n\tfor _, name := range note.Order {\n\t\tfmt.Println(name)\n\t}\n}\n")
		} else if starts {
			fmt.Fprintf(&b, "\nfunc init() { note.Order = append(note.Order, %q) }\n", name)
		}
		files[file] = b.String()
	}
	for name, text := range files {
		if err := writeFile(filepath.Join(dir, name), text); err != nil {
			return err
		}
	}
	return nil
}

func writeFile(name, text string) error {
	if err := os.MkdirAll(filepath.Dir(name), 0o755); err != nil {
		return err
	}
	return os.WriteFile(name, []byte(text), 0o644)
}

// rules says in which order the program's packages start according to Go's specification, and
// according to Go's linker.
//
// Both take the first package by name whose imports have all started, again and again. They differ in
// the packages and in the names. The specification takes all packages by their import path. The linker
// only knows packages that have something to start, themselves or in an import, and it compares the
// names of their start-up tasks, in which a dot is written as %2e.
func (p program) rules(dir string) (spec, linker []string, err error) {
	list, err := command(dir, "go", "list", "-deps", "-f", `{{.ImportPath}} {{join .Imports " "}}`, ".")
	if err != nil {
		return nil, nil, err
	}
	imports := map[string][]string{}
	for line := range strings.Lines(list) {
		f := strings.Fields(line)
		imports[f[0]] = f[1:]
	}

	// Which packages of Go's library have something to start can be seen in the finished program.
	symbols, err := command(dir, "go", "tool", "nm", "program.exe")
	if err != nil {
		return nil, nil, err
	}
	tasks := map[string]bool{}
	for name := range imports {
		tasks[name] = starts(p, name) || strings.Contains(symbols, " "+task(name))
	}
	for again := true; again; {
		again = false
		for name, list := range imports {
			if !tasks[name] && slices.ContainsFunc(list, func(i string) bool { return tasks[i] }) {
				tasks[name], again = true, true
			}
		}
	}
	some := map[string][]string{}
	for name, list := range imports {
		if tasks[name] {
			some[name] = slices.DeleteFunc(slices.Clone(list), func(i string) bool { return !tasks[i] })
		}
	}

	ours := func(order []string) []string {
		var out []string
		for _, name := range order {
			if starts(p, name) {
				out = append(out, strings.TrimPrefix(name, module))
			}
		}
		return out
	}
	path := func(name string) string { return name }
	return ours(order(imports, path)), ours(order(some, task)), nil
}

// starts says whether a package of the program has start-up code of its own.
func starts(p program, path string) bool {
	name, ok := strings.CutPrefix(path, module)
	return ok && (strings.Contains(p.text, "; "+name+"!:") || strings.Contains(p.text+";", "; "+name+"!;"))
}

// task is the name of a package's start-up task in the linker.
func task(path string) string {
	slash := strings.LastIndex(path, "/") + 1
	return path[:slash] + strings.ReplaceAll(path[slash:], ".", "%2e") + "..inittask"
}

// order takes the package with the first name whose imports have all been taken, until none is left.
func order(imports map[string][]string, name func(string) string) []string {
	waits, users := map[string]int{}, map[string][]string{}
	var ready names
	for p, list := range imports {
		waits[p] = len(list)
		for _, i := range list {
			users[i] = append(users[i], p)
		}
		if len(list) == 0 {
			ready = append(ready, [2]string{name(p), p})
		}
	}
	heap.Init(&ready)
	var order []string
	for len(ready) > 0 {
		p := heap.Pop(&ready).([2]string)[1]
		order = append(order, p)
		for _, u := range users[p] {
			if waits[u]--; waits[u] == 0 {
				heap.Push(&ready, [2]string{name(u), u})
			}
		}
	}
	return order
}

// names is a heap of packages, each with the name that it is sorted by.
type names [][2]string

func (n names) Len() int           { return len(n) }
func (n names) Less(i, j int) bool { return n[i][0] < n[j][0] }
func (n names) Swap(i, j int)      { n[i], n[j] = n[j], n[i] }
func (n *names) Push(x any)        { *n = append(*n, x.([2]string)) }
func (n *names) Pop() any {
	last := len(*n) - 1
	x := (*n)[last]
	*n = (*n)[:last]
	return x
}
