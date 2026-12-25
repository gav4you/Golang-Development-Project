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
	"slices"
	"strings"
	"sync"
)

// The versions of the Go Web Platform that result.txt is about: from before the repairs of 25 December
// 2026, from the beginning of this experiment, with all but one of its findings repaired, and with all.
// Before the last two, the platform moved to a repository of its own.
var versions = []version{
	{"20daf8bad3a30ccd224949ec5f8de2050056828d", "origin", "go-web-platform/platform"},
	{"d877678dd519763a8a84c3842fc80dfda0e0d016", "origin", "go-web-platform/platform"},
	{"a400b52eefa8da1f1e823bcc13f308de4853ff0a", "https://github.com/gav4you/go-web", "platform"},
	{"d8710c3c3f9b57470bfd0640ba7bbe9eb0cc2992", "https://github.com/gav4you/go-web", "platform"},
}

type version struct{ commit, repository, folder string }

// random is how many random pages every version gets for result.txt.
const random = 200

// all asks every version for the small pages in testdata and for random ones, and compares the answers
// with result.txt.
func all(c *checker, dir string, update bool) (bool, error) {
	recorded, err := os.ReadFile("result.txt")
	if err != nil && !update {
		return false, err
	}
	if err := fetch(); err != nil {
		return false, err
	}
	files, err := filepath.Glob("testdata/*.go")
	if err != nil {
		return false, err
	}
	var small []sample
	for _, file := range files {
		s, err := readSample(file)
		if err != nil {
			return false, err
		}
		small = append(small, s)
	}
	pages := c.samples(1, random)

	var titles []string
	var first, answers [][]answer // of the small pages, and of the random ones
	for _, v := range versions {
		dir := filepath.Join(dir, v.commit)
		if err := v.get(dir); err != nil {
			return false, err
		}
		p, err := newPlatform(dir, filepath.Join(dir, v.folder, ".."))
		if err != nil {
			return false, err
		}
		a, err := p.compareAll(small, nil)
		if err != nil {
			return false, err
		}
		b, err := p.compareAll(pages, c.without)
		if err != nil {
			return false, err
		}
		titles = append(titles, v.commit[:7])
		first = append(first, a)
		answers = append(answers, b)
	}

	var b strings.Builder
	line(&b, "The smallest pages", titles...)
	for i, s := range small {
		var cells []string
		for _, a := range first {
			cells = append(cells, a[i].verdict.String())
		}
		line(&b, s.name, cells...)
	}
	b.WriteString("\n" + count(titles, answers))
	text := b.String()
	fmt.Print(text)
	if update {
		return true, os.WriteFile("result.txt", []byte(text), 0o644)
	}
	if text != strings.ReplaceAll(string(recorded), "\r\n", "\n") {
		fmt.Println("\nThis is NOT the recorded result, see result.txt.")
		return false, nil
	}
	fmt.Println("\nThis is the recorded result.")
	return true, nil
}

func line(b *strings.Builder, first string, cells ...string) {
	text := fmt.Sprintf("%-42s", first)
	for _, cell := range cells {
		text += fmt.Sprintf("  %-26s", cell)
	}
	b.WriteString(strings.TrimRight(text, " ") + "\n")
}

// count counts the answers of random pages. Every version has a column.
func count(titles []string, all [][]answer) string {
	var b strings.Builder
	line(&b, fmt.Sprint(len(all[0]), " random pages"), titles...)
	for v := same; v <= wrong; v++ {
		var cells []string
		for _, answers := range all {
			n := 0
			for _, a := range answers {
				if a.verdict == v {
					n++
				}
			}
			cells = append(cells, fmt.Sprint(n))
		}
		line(&b, v.String(), cells...)
	}
	return b.String()
}

// A sample is a page with a name.
type sample struct{ name, code string }

func readSample(file string) (sample, error) {
	text, err := os.ReadFile(file)
	return sample{filepath.Base(file), strings.ReplaceAll(string(text), "\r\n", "\n")}, err
}

// samples writes count random pages. It leaves out those that Go wouldn't accept.
func (c *checker) samples(seed uint64, count int) []sample {
	list := make([]sample, count)
	each(count, 4, func(i int) error {
		n := seed + uint64(i)
		list[i] = sample{fmt.Sprint("page ", n), c.without(generate(n))}
		return nil
	})
	return slices.DeleteFunc(list, func(s sample) bool { return s.code == "" })
}

// each calls f with 0 to count-1, at most limit at the same time.
func each(count, limit int, f func(int) error) error {
	errs := make([]error, count)
	var group sync.WaitGroup
	slots := make(chan bool, limit)
	for i := range count {
		slots <- true
		group.Go(func() {
			errs[i] = f(i)
			<-slots
		})
	}
	group.Wait()
	return errors.Join(errs...)
}

// newPlatform builds the translator of the Go Web Platform in goweb.
func newPlatform(dir, goweb string) (platform, error) {
	path, err := filepath.Abs(filepath.Join(goweb, "platform"))
	if err != nil {
		return platform{}, err
	}
	text, err := os.ReadFile(filepath.Join(path, "go.mod"))
	if err != nil {
		return platform{}, err
	}
	_, module, _ := strings.Cut(string(text), "module ")
	module, _, _ = strings.Cut(module, "\n")
	dir = filepath.Join(dir, "translate")
	p := platform{dir: path, module: strings.TrimSpace(module), tool: filepath.Join(dir, "translate.exe")}
	if err := errors.Join(p.write(filepath.Join(dir, "main.go"), translate), p.write(filepath.Join(dir, "go.mod"), p.goMod("example.test/translate"))); err != nil {
		return p, err
	}
	_, err = command(dir, "go", "build", "-o", p.tool, ".")
	return p, err
}

// compareAll compares any number of pages, see compare.
func (p platform) compareAll(pages []sample, repair func(string, ...int) string) ([]answer, error) {
	answers := make([]answer, len(pages))
	err := each((len(pages)+batch-1)/batch, 3, func(i int) error {
		first := i * batch
		var codes []string
		for _, s := range pages[first:min(first+batch, len(pages))] {
			codes = append(codes, s.code)
		}
		some, err := p.compare(codes, repair)
		copy(answers[first:], some)
		return err
	})
	return answers, err
}

// fetch gets the commits that are not here yet, one after the other: Git can't do it twice at the same time.
func fetch() error {
	args := []string{"fetch", "--no-tags"}
	if shallow, err := exec.Command("git", "rev-parse", "--is-shallow-repository").Output(); err != nil {
		return fmt.Errorf("this needs the repository, not only its files: %w", err)
	} else if strings.TrimSpace(string(shallow)) == "true" {
		args = append(args, "--depth=1")
	}
	for _, v := range versions {
		if exec.Command("git", "cat-file", "-e", v.commit).Run() == nil {
			continue
		}
		args := append(slices.Clip(args), v.repository, v.commit)
		if out, err := exec.Command("git", args...).CombinedOutput(); err != nil {
			return fmt.Errorf("git %s: %w\n%s", strings.Join(args, " "), err, out)
		}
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
	cmd := exec.Command("git", "archive", v.commit, v.folder)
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
