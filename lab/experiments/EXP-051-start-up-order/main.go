// Command EXP-051-start-up-order writes small Go programs, runs them, and shows in which order Go
// starts their packages. It compares that with two rules, and with the Go Web Platform.
//
//	go run .                 compare everything with result.txt
//	go run . -update         write result.txt
//	go run . -go go1.21.13   only ask Go, in this version
//	go run . -goweb DIR      only ask the Go Web Platform in DIR, such as ../../../go-web-platform
package main

import (
	"bytes"
	"errors"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"sync"
)

func main() {
	update := flag.Bool("update", false, "write result.txt instead of comparing with it")
	version := flag.String("go", "", "only ask Go, in this version")
	goweb := flag.String("goweb", "", "only ask the Go Web Platform in this directory")
	flag.Parse()
	ok, err := run(*update, *version, *goweb)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	if !ok {
		os.Exit(1)
	}
}

func run(update bool, version, goweb string) (bool, error) {
	recorded, err := os.ReadFile("result.txt")
	if err != nil && !update {
		return false, err
	}
	want := strings.ReplaceAll(string(recorded), "\r\n", "\n")
	dir, err := os.MkdirTemp("", "EXP-051")
	if err != nil {
		return false, err
	}
	defer os.RemoveAll(dir)

	if version != "" {
		os.Setenv("GOTOOLCHAIN", version)
		text, err := askGo(dir)
		fmt.Print(text)
		return err == nil && verdict(strings.HasPrefix(want, text)), err
	}
	if goweb != "" {
		answers, err := askGoWeb(dir, goweb)
		fmt.Print(table([]string{"Go Web says"}, [][]answer{answers}))
		return !slices.ContainsFunc(answers, answer.wrong), err
	}

	// Both parts work at the same time.
	var second string
	var secondErr error
	var group sync.WaitGroup
	group.Go(func() { second, secondErr = askVersions(dir) })
	first, err := askGo(dir)
	group.Wait()
	if err := errors.Join(err, secondErr); err != nil {
		return false, err
	}
	text := first + "\n" + second
	fmt.Print(text)
	if update {
		return true, os.WriteFile("result.txt", []byte(text), 0o644)
	}
	return verdict(text == want), nil
}

func verdict(same bool) bool {
	if same {
		fmt.Println("\nThis is the recorded result.")
	} else {
		fmt.Println("\nThis is NOT the recorded result, see result.txt.")
	}
	return same
}

// askGo runs every program and compares the order with both rules.
func askGo(dir string) (string, error) {
	var b strings.Builder
	fmt.Fprintf(&b, "%-10s  %-28s  %-28s  %s\n", "Program", "Go starts", "The specification says", "The linker's rule says")
	for _, p := range append(slices.Clone(small), large...) {
		root := filepath.Join(dir, "programs", strings.ReplaceAll(p.name, " ", "-"))
		if err := p.write(root); err != nil {
			return "", err
		}
		out, err := command(root, "go", "build", "-o", "program.exe", ".")
		if err != nil {
			return "", err
		}
		if out, err = command(root, filepath.Join(root, "program.exe")); err != nil {
			return "", err
		}
		starts := strings.Fields(out)
		spec, linker, err := p.rules(root)
		if err != nil {
			return "", err
		}
		fmt.Fprintf(&b, "%-10s  %-28s  %-28s  %s\n", p.name, show(starts, nil), show(spec, starts), show(linker, starts))
	}
	return b.String(), nil
}

// show writes an order, or how much of it differs from what Go does.
func show(order, real []string) string {
	if slices.Equal(order, real) {
		return "the same"
	}
	if len(order) <= 4 {
		return strings.Join(order, ", ")
	}
	if real == nil {
		return fmt.Sprintf("%d packages", len(order))
	}
	places := 0
	for i := range order {
		if order[i] != real[i] {
			places++
		}
	}
	return fmt.Sprintf("another one in %d places", places)
}

// command runs a program in dir and returns what it prints.
func command(dir, name string, args ...string) (string, error) {
	cmd := exec.Command(name, args...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "GOFLAGS=-mod=mod", "GOWORK=off")
	var errs bytes.Buffer
	cmd.Stderr = &errs
	out, err := cmd.Output()
	if err != nil {
		return string(out), fmt.Errorf("%s %s: %w\n%s", name, strings.Join(args, " "), err, errs.Bytes())
	}
	return strings.TrimSpace(string(out)), nil
}
