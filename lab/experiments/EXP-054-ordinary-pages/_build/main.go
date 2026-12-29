// Command build asks the Go Web Platform to turn the pages of _pages into JavaScript, and writes them
// as JSON. A page that it refuses comes with the reason.
package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"

	"PLATFORM/emit"
)

type page struct {
	Refused   string            `json:"refused,omitempty"`
	Head, End string            // what goes into the head, and to the end of the body
	Files     map[string]string // the JavaScript
}

func main() {
	pages, err := build()
	if err == nil {
		err = json.NewEncoder(os.Stdout).Encode(pages)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func build() (map[string]page, error) {
	prog, err := emit.Load(".", "./pages/...")
	if err != nil {
		return nil, err
	}
	scenarios, err := filepath.Glob("pages/*.go")
	if err != nil {
		return nil, err
	}
	apps, err := filepath.Glob("pages/*/*.go")
	if err != nil {
		return nil, err
	}
	pages := map[string]page{}
	for _, file := range append(scenarios, apps...) {
		text, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}
		folder := filepath.ToSlash(filepath.Dir(file))
		for _, m := range regexp.MustCompile(`(?m)^var (\w+) = web\.Page\[`).FindAllSubmatch(text, -1) {
			name := string(m[1])
			o, err := prog.Page("example.test/build/"+folder, name, emit.Options{})
			if folder != "pages" { // an app of its own
				name = path.Base(folder)
			}
			if err != nil {
				pages[name] = page{Refused: err.Error()}
				continue
			}
			address := func(m *emit.Module) string {
				if m.Name == "" {
					return "./open.js"
				}
				return "./" + strings.ReplaceAll(m.Name, "/", "-") + ".js"
			}
			p := page{Files: map[string]string{}}
			for _, m := range o.Modules {
				p.Files[address(m)] = m.Code
			}
			tags := o.Tags(address)
			p.Head = tags.Head
			if p.End, err = tags.Body("page "+name, "DATA", false); err != nil {
				return nil, err
			}
			pages[name] = p
		}
	}
	return pages, nil
}
