// Command EXP-055-deliberate-mistakes puts small mistakes into the Go Web Platform, one at a time, and
// counts how many its own tests notice. It needs Node.js 22 or newer.
//
//	go run .             compare everything with result.txt
//	go run . -update     write result.txt
//	go run . -goweb DIR  test the platform in DIR, such as a copy of its repository
package main

import (
	_ "embed"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

var (
	//go:embed _programs/main.go
	programs string
	//go:embed _places/places.go
	places string
)

func main() {
	update := flag.Bool("update", false, "write result.txt instead of comparing with it")
	goweb := flag.String("goweb", "", "test the Go Web Platform in this directory")
	flag.Parse()
	text, err := run(*goweb)
	fmt.Print(text)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	if *goweb != "" {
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
		fmt.Println("This is NOT the recorded result, see result.txt.")
		os.Exit(1)
	}
	fmt.Println("This is the recorded result.")
}

// exact is the text without the lines that start with ~, because they change with the computer.
func exact(text string) string {
	var out strings.Builder
	for line := range strings.Lines(strings.ReplaceAll(text, "\r\n", "\n")) {
		if !strings.HasPrefix(line, "~ ") {
			out.WriteString(line)
		}
	}
	return out.String()
}

func run(goweb string) (string, error) {
	work, err := os.MkdirTemp("", "EXP-055")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(work)
	which := "at " + commit[:7]
	platform, err := get(filepath.Join(work, "platform"))
	if goweb != "" { // a copy, because the comparison writes into it
		which, platform = "in "+goweb, filepath.Join(work, "copy")
		err = os.CopyFS(platform, os.DirFS(filepath.Join(goweb, "platform")))
	}
	if err != nil {
		return "", err
	}
	name, err := command(platform, "go", "list", "-m")
	if err != nil {
		return "", err
	}
	// The platform's own command grid writes its page and what Go says to it.
	if _, err := command(platform, "go", "run", "./internal/grid", work); err != nil {
		return "", err
	}
	for file, text := range map[string]string{"programs/main.go": programs, "places/places.go": places} {
		text = strings.ReplaceAll(text, "PLATFORM", strings.TrimSpace(string(name)))
		if err := write(filepath.Join(platform, "out", file), text); err != nil {
			return "", err
		}
	}
	if _, err := command(platform, "go", "run", "./out/programs", work); err != nil {
		return "", err
	}
	out, err := command(".", "node", "--expose-internals", "run.mjs", platform, work)
	return "The Go Web Platform " + which + "\n\n" + string(out), err
}
