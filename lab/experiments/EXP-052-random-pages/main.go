// Command EXP-052-random-pages writes random pages, and compares what they do with Go and with the Go
// Web Platform.
//
//	go run .                             compare everything with result.txt
//	go run . -update                     write result.txt
//	go run . -goweb DIR -seed 1000       100 other pages with the Go Web Platform in DIR
//	go run . -goweb DIR -page FILE       only the page in this file
//
// With -shrink, a page that fails gets as small as possible.
package main

import (
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"sync"
)

func main() {
	update := flag.Bool("update", false, "write result.txt instead of comparing with it")
	goweb := flag.String("goweb", "", "only the Go Web Platform in this directory")
	seed := flag.Uint64("seed", 1, "the number of the first random page")
	pages := flag.Int("pages", batch, "how many random pages")
	page := flag.String("page", "", "only the page in this file, such as testdata/copy-pointer.go")
	small := flag.Bool("shrink", false, "make the pages that fail smaller")
	flag.Parse()
	ok, err := run(*update, *goweb, *seed, *pages, *page, *small)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	if !ok {
		os.Exit(1)
	}
}

func run(update bool, goweb string, seed uint64, pages int, page string, small bool) (bool, error) {
	c, err := newChecker()
	if err != nil {
		return false, err
	}
	dir, err := os.MkdirTemp("", "EXP-052")
	if err != nil {
		return false, err
	}
	defer os.RemoveAll(dir)
	// Thousands of pages would fill Go's own cache with gigabytes.
	os.Setenv("GOCACHE", filepath.Join(dir, "cache"))
	if goweb == "" {
		return all(c, dir, update)
	}

	p, err := newPlatform(dir, goweb)
	if err != nil {
		return false, err
	}
	if page != "" {
		one, err := readSample(page)
		if err != nil {
			return false, err
		}
		return try(c, p, 1, func(int) []sample { return []sample{one} }, nil, small)
	}
	return try(c, p, (pages+batch-1)/batch, func(i int) []sample {
		return c.samples(seed+uint64(i*batch), min(batch, pages-i*batch))
	}, c.without, small)
}

// try compares batches of pages with one version, and shows those where it or Go is wrong. It returns
// true if it never is.
func try(c *checker, p platform, batches int, make func(i int) []sample, repair func(string, ...int) string, small bool) (bool, error) {
	var lock sync.Mutex
	var all []answer
	ok := true
	err := each(batches, 3, func(i int) error {
		some := make(i)
		answers, err := p.compareAll(some, repair)
		if err != nil {
			return err
		}
		for i, a := range answers {
			answers[i].code = "" // there can be many
			if a.verdict < itself && (repair != nil || a.verdict != refused) {
				continue
			}
			text := fmt.Sprintf("%s: %s, %s\n", some[i].name, a.verdict, a.why)
			if small {
				text += pretty(c.shrink(p, a)) + "\n"
			}
			lock.Lock()
			fmt.Print(text)
			ok = ok && a.verdict == itself
			lock.Unlock()
		}
		lock.Lock()
		all = append(all, answers...)
		lock.Unlock()
		return nil
	})
	fmt.Print(count([]string{"Go Web"}, [][]answer{all}))
	return ok, err
}
