// Command EXP-053-ordinary-go shows how much ordinary Go the Go Web Platform accepts, and whether all of
// that gives the same results as Go. It takes its programs from places that know nothing of the platform:
// Go's own tests, Go's specification, and popular modules.
//
//	go run .                 compare everything with result.txt
//	go run . -update         write result.txt
//	go run . -goweb DIR      ask the platform in DIR, such as ../../../go-web-platform
//	go run . -only language  only one part: language, library, tests, modules or older
//	go run . -v              also name each refused program and the reasons
package main

import (
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

func main() {
	update := flag.Bool("update", false, "write result.txt instead of comparing with it")
	goweb := flag.String("goweb", "", "ask the Go Web Platform in this directory")
	only := flag.String("only", "", "only this part: language, library, tests, modules or older")
	all := flag.Bool("v", false, "name each refused program and the reasons")
	flag.Parse()
	text, err := run(*goweb, *only, *all)
	fmt.Print(text)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	if *goweb != "" || *only != "" || *all {
		return
	}
	if *update {
		if err := os.WriteFile("result.txt", []byte(text), 0o644); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(2)
		}
		return
	}
	recorded, err := os.ReadFile("result.txt")
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	if exact(string(recorded)) != exact(text) {
		fmt.Println("\nThis is NOT the recorded result, see result.txt.")
		os.Exit(1)
	}
	fmt.Println("\nThis is the recorded result.")
}

func run(goweb, only string, all bool) (string, error) {
	work, err := os.MkdirTemp("", "EXP-053")
	if err != nil {
		return "", err
	}
	defer remove(work)
	p, err := newPlatform(work, goweb, commit)
	if err != nil {
		return "", err
	}
	var out strings.Builder
	which := "at " + commit[:7]
	if goweb != "" {
		which = "in " + goweb
	}
	fmt.Fprintf(&out, "The Go Web Platform %s, with %s\n", which, runtime.Version())
	for _, part := range []struct {
		name string
		run  func(dir string) error
	}{
		{"language", func(dir string) error {
			tests := cases(language)
			err := p.compareIn(dir, tests)
			fmt.Fprintf(&out, "\nThe language: %d features of Go's specification\n", len(tests))
			results(&out, tests)
			group := ""
			for _, t := range tests {
				if t.group != group {
					group = t.group
					fmt.Fprintf(&out, "  %s\n", group)
				}
				fmt.Fprintf(&out, "    %-10s %s\n", short[t.result], t.name)
				detail(&out, t, all)
			}
			return err
		}},
		{"library", func(dir string) error {
			tests := cases(library)
			err := p.compareIn(dir, tests)
			fmt.Fprintf(&out, "\nThe library: the %d functions that most of the 64 modules call\n", len(tests))
			works := map[bool][]string{}
			for _, t := range tests {
				ok := t.result != refused && t.result != crashed
				works[ok] = append(works[ok], t.name)
			}
			fmt.Fprintf(&out, "  page code can use %d: %s\n", len(works[true]), strings.Join(works[true], ", "))
			fmt.Fprintf(&out, "  the most used of the others: %s\n", strings.Join(works[false][:40], ", "))
			return err
		}},
		{"tests", func(dir string) error {
			tests, err := goTests()
			if err != nil {
				return err
			}
			err = p.compareIn(dir, tests)
			fmt.Fprintf(&out, "\nGo's own tests: %d programs, without what they print\n", len(tests))
			results(&out, tests)
			var units []unit
			for _, t := range tests {
				if t.result != useless {
					units = append(units, newUnit(t.refused, 1))
				}
				if t.result != right && t.result != refused && t.result != useless || all {
					fmt.Fprintf(&out, "    %-10s %s\n", short[t.result], t.name)
					detail(&out, t, all)
				}
			}
			ranking(&out, units)
			return err
		}},
		{"modules", func(dir string) error {
			s, err := p.askModules(dir)
			if err != nil {
				return err
			}
			per := map[string]int{}
			for _, f := range s.functions {
				per[f.module]++
			}
			usable, some := 0, map[string]bool{}
			var units []unit
			for _, f := range s.functions {
				// Every module counts the same, however many functions it has.
				units = append(units, newUnit(f.refused, 1/float64(per[f.module])))
				if len(f.refused) == 0 {
					usable++
					some[f.module] = true
				}
				if all {
					fmt.Fprintf(&out, "    %s\n", f.name)
					for _, r := range f.refused {
						fmt.Fprintf(&out, "               %s\n", r)
					}
				}
			}
			fmt.Fprintf(&out, "\nPopular modules: %d modules, %d packages, %d exported functions and methods\n", s.modules, s.packages, len(s.functions))
			fmt.Fprintf(&out, "  %d modules are refused as a whole, because their go.mod asks for Go 1.21 or older\n", s.old)
			fmt.Fprintf(&out, "  %d modules name no version. Go reads that as 1.16, see \"Packages\" above\n", s.silent)
			fmt.Fprint(&out, approximate(func(out *strings.Builder) {
				fmt.Fprintf(out, "  if all of them asked for a new Go, page code could use %d functions, of %d modules\n", usable, len(some))
				ranking(out, units)
			}))
			return nil
		}},
		{"older", func(dir string) error {
			// A test that finds nothing wrong only counts if it finds what is known to be wrong.
			before, err := newPlatform(filepath.Join(work, "before"), "", older)
			if err != nil {
				return err
			}
			tests := cases(language)
			err = before.compareIn(dir, tests)
			fmt.Fprintf(&out, "\nThe language again, with the older version %s\n", older[:7])
			for _, t := range tests {
				if t.result == wrong || t.result == crashed {
					fmt.Fprintf(&out, "    %-10s %s\n", short[t.result], t.name)
					detail(&out, t, all)
				}
			}
			return err
		}},
	} {
		if only != "" && only != part.name {
			continue
		}
		if err := part.run(filepath.Join(work, part.name)); err != nil {
			return out.String(), fmt.Errorf("%s: %w", part.name, err)
		}
	}
	return out.String(), nil
}

// approximate marks what depends on the speed of the computer, because the translator gets a limited
// time for each package.
func approximate(write func(out *strings.Builder)) string {
	var out, marked strings.Builder
	write(&out)
	for line := range strings.Lines(out.String()) {
		marked.WriteString("~ " + line)
	}
	return marked.String()
}

// exact is the text without the lines that approximate marked.
func exact(text string) string {
	var out strings.Builder
	for line := range strings.Lines(plain(text)) {
		if !strings.HasPrefix(line, "~ ") {
			out.WriteString(line)
		}
	}
	return out.String()
}

// plain takes out the carriage returns that Git can add on Windows.
func plain(text string) string { return strings.ReplaceAll(text, "\r\n", "\n") }

// oldModule is a module that names no version of Go. All rounds of its loop share one variable.
const oldModule = `package old

func Sum() int {
	var list []func() int
	for i := 0; i < 3; i++ {
		list = append(list, func() int { return i })
	}
	sum := 0
	for _, f := range list {
		sum += f()
	}
	return sum
}
`

// compareIn makes the module for the tests, and runs them.
func (p *platform) compareIn(dir string, tests []*test) error {
	old := filepath.Join(filepath.Dir(dir), "old")
	for file, text := range map[string]string{
		filepath.Join(dir, "go.mod"):        p.mod("site") + fmt.Sprintf("\nrequire example.test/old v0.0.0\n\nreplace example.test/old => %q\n", filepath.ToSlash(old)),
		filepath.Join(dir, "top", "top.go"): declarations,
		filepath.Join(old, "go.mod"):        "module example.test/old\n",
		filepath.Join(old, "old.go"):        oldModule,
	} {
		if err := write(file, text); err != nil {
			return err
		}
	}
	return p.compare(dir, tests)
}

var short = map[string]string{right: "right", refused: "refused", limited: "limit", wrong: wrong, crashed: "CRASH", useless: "-"}

func results(out *strings.Builder, tests []*test) {
	n := count(tests)
	for _, result := range []string{right, refused, limited, wrong, crashed, useless} {
		if n[result] > 0 {
			fmt.Fprintf(out, "  %4d  %s\n", n[result], result)
		}
	}
}

func detail(out *strings.Builder, t *test, all bool) {
	if t.detail != "" {
		fmt.Fprintf(out, "               %s\n", t.detail)
	}
	for _, r := range t.refused {
		if t.result == crashed {
			// Go's words for a crash depend on the computer: with too little room on the stack, Windows
			// stops the translator before it can say what was wrong.
			fmt.Fprintf(out, "~              %s\n", r)
		} else if all {
			fmt.Fprintf(out, "               %s\n", r)
		}
	}
}

func ranking(out *strings.Builder, units []unit) {
	now, order := rank(units)
	fmt.Fprintf(out, "  %.0f%% are accepted now. What would help most, one after the other:\n", 100*now)
	fmt.Fprintf(out, "    accepted with it   need it\n")
	for _, s := range order {
		if s.needed >= 0.01 {
			fmt.Fprintf(out, "    %14.0f%%   %6.0f%%   %s\n", 100*s.accepted, 100*s.needed, s.feature)
		}
	}
}

// remove deletes a folder with all that is in it, also what the go command protects.
func remove(dir string) error {
	filepath.WalkDir(dir, func(file string, d os.DirEntry, err error) error {
		if err == nil && d.IsDir() {
			os.Chmod(file, 0o755)
		}
		return nil
	})
	return os.RemoveAll(dir)
}
