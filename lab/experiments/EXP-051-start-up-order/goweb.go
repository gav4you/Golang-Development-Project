package main

import (
	"archive/tar"
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
)

// The versions of the Go Web Platform that result.txt is about.
var versions = []version{
	{"Go Web says", "20daf8bad3a30ccd224949ec5f8de2050056828d"},
	{"After the repair", "abb6956f9dafba37f9061b055d7ce28ccc7ce358"},
}

type version struct{ title, commit string }

// platformPath stands for the name of the platform's module, which its go.mod has.
const platformPath = "PLATFORM"

// In all of these programs, the packages middle and zeta write to the same place when they start, and
// neither imports the other. A page then shows what is there. The last one is a control: there, zeta
// imports middle, so that only one order is possible.
var shapes = []struct{ name, registry string }{
	{"a variable", `var last = "none"

func Set(name string) { last = name }
func Get() string     { return last }`},
	{"a map's key", `var table = map[string]string{"play": "none"}

func Set(name string) { table["play"] = name }
func Get() string     { return table["play"] }`},
	{"a map of functions", `var handlers = map[string]func() string{}

func Set(name string) { handlers["play"] = func() string { return name } }
func Get() string     { return handlers["play"]() }`},
	{"the first one wins", `var table = map[string]string{}

func Set(name string) {
	if table["play"] == "" {
		table["play"] = name
	}
}
func Get() string { return table["play"] }`},
	{"a slice's element", `var list = []string{"none"}

func Set(name string) { list[0] = name }
func Get() string     { return list[0] }`},
	{"copy into a slice", `var list = []string{"none"}

func Set(name string) { copy(list, []string{name}) }
func Get() string     { return list[0] }`},
	{"an array's element", `var list = [1]string{"none"}

func Set(name string) { list[0] = name }
func Get() string     { return list[0] }`},
	{"a struct's field", `type box struct{ name string }

var b = box{name: "none"}

func Set(name string) { b.name = name }
func Get() string     { return b.name }`},
	{"through a pointer", `type box struct{ name string }

var b = &box{name: "none"}

func Set(name string) { b.name = name }
func Get() string     { return b.name }`},
	{"by a method", `type box struct{ name string }

func (b *box) put(name string) { b.name = name }

var b = &box{name: "none"}

func Set(name string) { b.put(name) }
func Get() string     { return b.name }`},
	{control, `var table = map[string]string{"play": "none"}

func Set(name string) { table["play"] = name }
func Get() string     { return table["play"] }`},
}

const control = "Control: one order"

const page = `package main

import (
	"fmt"

	_ "site/alpha"
	_ "site/middle"
	"site/registry"

	"` + platformPath + `/web"
)

type State struct{ Name string }

func open(s *State, b *web.Browser, start web.Start) {}

func look(s *State, b *web.Browser, e web.Event) { s.Name = registry.Get() }

var Page = web.Page[State]{Open: open, Actions: []web.Action[State]{{Name: "look", Do: look}}}

func main() {
	var s State
	Page.Actions[0].Do(&s, &web.Browser{}, web.Event{Name: "look"})
	fmt.Println(s.Name)
}
`

// translate turns the page of each directory into JavaScript, or says why it was refused.
const translate = `package main

import (
	"fmt"
	"os"
	"path/filepath"

	"` + platformPath + `/emit"
)

const driver = ` + "`" + `export default async (page) => {
	const { state, browser, actions, event } = page;
	for (const [name, run] of actions) run(state, browser, Object.assign(event(), { Name: name }));
	console.log(state.Name);
};` + "`" + `

func main() {
	for _, dir := range os.Args[1:] {
		if err := page(dir); err != nil {
			os.WriteFile(filepath.Join(dir, "refused.txt"), []byte(err.Error()), 0o644)
		}
	}
}

func page(dir string) error {
	prog, err := emit.Load(dir, ".")
	if err != nil {
		return err
	}
	out, err := prog.Page("site", "Page", emit.Options{Browser: driver})
	if err != nil {
		return err
	}
	if len(out.Modules) != 1 {
		return fmt.Errorf("%d modules instead of one", len(out.Modules))
	}
	return os.WriteFile(filepath.Join(dir, "page.mjs"), []byte(out.Modules[0].Code), 0o644)
}
`

// fetch gets the commits that are not here yet, all at once: Git can't do it twice at the same time.
func fetch() error {
	args := []string{"fetch", "--no-tags", "origin"}
	if shallow, err := exec.Command("git", "rev-parse", "--is-shallow-repository").Output(); err != nil {
		return fmt.Errorf("this needs the repository, not only its files: %w", err)
	} else if strings.TrimSpace(string(shallow)) == "true" {
		args = append(args, "--depth=1")
	}
	known := len(args)
	for _, v := range versions {
		if exec.Command("git", "cat-file", "-e", v.commit).Run() != nil {
			args = append(args, v.commit)
		}
	}
	if len(args) == known {
		return nil
	}
	if out, err := exec.Command("git", args...).CombinedOutput(); err != nil {
		return fmt.Errorf("git %s: %w\n%s", strings.Join(args, " "), err, out)
	}
	return nil
}

// get writes the platform's code of a version into dir, without touching the files here.
func (v version) get(dir string) error {
	// The paths of git archive start in the current directory, so it runs at the top.
	top, err := exec.Command("git", "rev-parse", "--show-toplevel").Output()
	if err != nil {
		return err
	}
	cmd := exec.Command("git", "archive", v.commit, "go-web-platform/platform")
	cmd.Dir = strings.TrimSpace(string(top))
	files, err := cmd.Output()
	if err != nil {
		return fmt.Errorf("git archive: %w", err)
	}
	for r := tar.NewReader(bytes.NewReader(files)); ; {
		h, err := r.Next()
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
		if h.Typeflag != tar.TypeReg {
			continue
		}
		name, err := filepath.Localize(h.Name)
		if err != nil {
			return err
		}
		text, err := io.ReadAll(r)
		if err != nil {
			return err
		}
		if err := writeFile(filepath.Join(dir, name), string(text)); err != nil {
			return err
		}
	}
}

// askVersions asks every version, and puts the answers next to each other.
func askVersions(dir string) (string, error) {
	if err := fetch(); err != nil {
		return "", err
	}
	all := make([][]answer, len(versions))
	errs := make([]error, len(versions))
	var titles []string
	var group sync.WaitGroup
	for i, v := range versions {
		titles = append(titles, v.title)
		group.Go(func() {
			dir := filepath.Join(dir, v.commit)
			if errs[i] = v.get(dir); errs[i] == nil {
				all[i], errs[i] = askGoWeb(dir, filepath.Join(dir, "go-web-platform"))
			}
		})
	}
	group.Wait()
	return table(titles, all), errors.Join(errs...)
}

// An answer is what a page shows with Go, and as the JavaScript that the platform makes of it.
type answer struct{ real, web string }

func (a answer) wrong() bool { return a.web != a.real && a.web != refused }

const refused = "refused"

// askGoWeb returns the answer of every page.
func askGoWeb(dir, platform string) ([]answer, error) {
	platform, err := filepath.Abs(filepath.Join(platform, "platform"))
	if err != nil {
		return nil, err
	}
	text, err := os.ReadFile(filepath.Join(platform, "go.mod"))
	if err != nil {
		return nil, err
	}
	_, module, _ := strings.Cut(string(text), "module ")
	module, _, _ = strings.Cut(module, "\n")
	write := func(name, text string) error {
		return writeFile(name, strings.ReplaceAll(text, platformPath, strings.TrimSpace(module)))
	}
	mod := func(name string) string {
		return fmt.Sprintf("module %s\n\ngo 1.26\n\nrequire %s v0.0.0\n\nreplace %s => %q\n", name, platformPath, platformPath, filepath.ToSlash(platform))
	}
	var dirs []string
	for i, s := range shapes {
		d := filepath.Join(dir, "pages", fmt.Sprint(i))
		zeta := "package zeta\n\nimport \"site/registry\"\n\nfunc init() { registry.Set(\"zeta\") }\n"
		if s.name == control {
			zeta = strings.Replace(zeta, "import ", "import _ \"site/middle\"\nimport ", 1)
		}
		for name, text := range map[string]string{
			"go.mod":        mod("site"),
			"main.go":       page,
			"registry/r.go": "package registry\n\n" + s.registry + "\n",
			"alpha/a.go":    "package alpha\n\nimport _ \"site/zeta\"\n",
			"middle/m.go":   "package middle\n\nimport \"site/registry\"\n\nfunc init() { registry.Set(\"middle\") }\n",
			"zeta/z.go":     zeta,
		} {
			if err := write(filepath.Join(d, name), text); err != nil {
				return nil, err
			}
		}
		dirs = append(dirs, d)
	}
	tool := filepath.Join(dir, "translate")
	if err := write(filepath.Join(tool, "go.mod"), mod("example.test/translate")); err != nil {
		return nil, err
	}
	if err := write(filepath.Join(tool, "main.go"), translate); err != nil {
		return nil, err
	}
	if _, err := command(tool, "go", append([]string{"run", "."}, dirs...)...); err != nil {
		return nil, err
	}

	var answers []answer
	for i := range shapes {
		var a answer
		if a.real, err = command(dirs[i], "go", "run", "."); err != nil {
			return nil, err
		}
		if text, err := os.ReadFile(filepath.Join(dirs[i], "refused.txt")); err == nil {
			a.web = refused
			if !strings.Contains(string(text), "the order is not certain") {
				a.web = "refused for another reason: " + strings.TrimSpace(string(text))
			}
		} else if a.web, err = command(dirs[i], "node", "page.mjs"); err != nil {
			return nil, err
		}
		answers = append(answers, a)
	}
	return answers, nil
}

// table has a line for every page, and a column for what each version of the platform says.
func table(titles []string, all [][]answer) string {
	var b strings.Builder
	line := func(cells ...string) {
		text := ""
		for _, cell := range cells {
			text += fmt.Sprintf("%-22s", cell)
		}
		b.WriteString(strings.TrimRight(text, " ") + "\n")
	}
	line(append([]string{"Both packages change", "Go says"}, titles...)...)
	wrong := make([]int, len(all))
	for i, s := range shapes {
		cells := []string{s.name, ""}
		for j, answers := range all {
			if len(answers) == 0 {
				continue // it couldn't be asked, and the error says why
			}
			a := answers[i]
			cells[1] = a.real
			if a.wrong() {
				wrong[j]++
				a.web += ", WRONG"
			}
			cells = append(cells, a.web)
		}
		line(cells...)
	}
	cells := []string{fmt.Sprintf("Wrong, of %d", len(shapes)), ""}
	for _, n := range wrong {
		cells = append(cells, fmt.Sprint(n))
	}
	line(cells...)
	return b.String()
}
