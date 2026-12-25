// Command EXP-054-ordinary-pages makes small pages that do what ordinary websites do, each by hand in
// JavaScript and with the Go Web Platform, and uses them in Chrome as a visitor does. It needs Node.js 24.
//
//	go run .               compare everything with result.txt
//	go run . -update       write result.txt
//	go run . -goweb DIR    ask the platform in DIR, such as a copy of its repository
//	go run . -chrome FILE  use this browser
//	go run . -only TEXT    only the scenarios with this text in their name
package main

import (
	"embed"
	"flag"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

//go:embed _pages/*.go _pages/*/*.go _build/*.go
var files embed.FS

func main() {
	update := flag.Bool("update", false, "write result.txt instead of comparing with it")
	goweb := flag.String("goweb", "", "ask the Go Web Platform in this directory")
	chrome := flag.String("chrome", "", "the browser")
	only := flag.String("only", "", "only the scenarios with this text in their name")
	flag.Parse()
	text, err := run(*goweb, *chrome, *only)
	fmt.Print(text)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	if *goweb != "" || *only != "" {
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

// exact is the text without the lines that start with ~, because they change with the browser.
func exact(text string) string {
	var out strings.Builder
	for line := range strings.Lines(strings.ReplaceAll(text, "\r\n", "\n")) {
		if !strings.HasPrefix(line, "~ ") {
			out.WriteString(line)
		}
	}
	return out.String()
}

func run(goweb, chrome, only string) (string, error) {
	work, err := os.MkdirTemp("", "EXP-054")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(work)
	which, platform := "at "+commit[:7], filepath.Join(goweb, "platform")
	if goweb == "" {
		platform, err = get(filepath.Join(work, "platform"))
	} else {
		which = "in " + goweb
		platform, err = filepath.Abs(platform)
	}
	if err != nil {
		return "", err
	}
	name, err := command(platform, "go", "list", "-m")
	if err != nil {
		return "", err
	}
	path := strings.TrimSpace(string(name))
	build := filepath.Join(work, "build")
	err = fs.WalkDir(files, ".", func(file string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		text, err := files.ReadFile(file)
		if err != nil {
			return err
		}
		to := strings.TrimPrefix(strings.TrimPrefix(file, "_build/"), "_")
		return write(filepath.Join(build, to), strings.ReplaceAll(string(text), "PLATFORM", path))
	})
	if err != nil {
		return "", err
	}
	mod := fmt.Sprintf("module example.test/build\n\ngo 1.26\n\nrequire %s v0.0.0\n\nreplace %s => %q\n", path, path, filepath.ToSlash(platform))
	if err := write(filepath.Join(build, "go.mod"), mod); err != nil {
		return "", err
	}
	pages, err := command(build, "go", "run", ".")
	if err != nil {
		return "", err
	}
	if err := write(filepath.Join(work, "pages.json"), string(pages)); err != nil {
		return "", err
	}
	out, err := command(".", "node", "run.mjs", filepath.Join(work, "pages.json"), filepath.Join(work, "site"), chrome, only)
	return "The Go Web Platform " + which + "\n" + string(out), err
}
