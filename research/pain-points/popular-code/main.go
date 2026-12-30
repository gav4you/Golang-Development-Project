// Popular-code counts how often Go's pain points turn up in the code of
// popular projects. It only reads the code and never runs it.
//
//	go run .              the projects in projects.txt
//	go run . DIR...       modules on this computer
package main

import (
	"archive/zip"
	"bufio"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
	"unicode"
)

var show = flag.String("show", "", "also list where these are: \"pointers returned as an error\", \"comments that begin with another name\", \"new contexts in a function that has a context\", \"sleeps in a function that has a context\", \"HTTP servers made without a time limit\", \"HTTP servers started in the short way\" or \"sends that the list of leaks would miss\"")

func main() {
	log.SetFlags(0)
	log.SetPrefix("popular-code: ")
	userCache, _ := os.UserCacheDir()
	cache := flag.String("cache", filepath.Join(userCache, "popular-code"), "`folder` for the downloads")
	workers := flag.Int("p", 3, "projects to read at the same time")
	flag.Parse()

	type job struct {
		name string
		open func() (fs.FS, error)
	}
	var jobs []job
	for _, dir := range flag.Args() {
		jobs = append(jobs, job{dir, func() (fs.FS, error) { return os.DirFS(dir), nil }})
	}
	if len(jobs) == 0 {
		names, err := readList("projects.txt")
		if err != nil {
			log.Fatal(err)
		}
		for _, name := range names {
			jobs = append(jobs, job{name, func() (fs.FS, error) { return download(*cache, name) }})
		}
	}

	std := newStandard()
	results := make([]*count, len(jobs))
	var wg sync.WaitGroup
	free := make(chan bool, max(1, *workers))
	for i, j := range jobs {
		free <- true
		wg.Go(func() {
			defer func() { <-free }()
			start := time.Now()
			code, err := j.open()
			if err == nil {
				results[i], err = read(j.name, code, std)
			}
			if err != nil {
				log.Fatalf("%s: %v", j.name, err)
			}
			fmt.Fprintf(os.Stderr, "%s: %d lines, %.0f s\n", j.name, results[i].n["lines"], time.Since(start).Seconds())
		})
	}
	wg.Wait()
	report(os.Stdout, results)
}

// readList gives the lines of a file without comments.
func readList(file string) ([]string, error) {
	f, err := os.Open(file)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	var lines []string
	s := bufio.NewScanner(f)
	for s.Scan() {
		if line, _, _ := strings.Cut(s.Text(), "#"); strings.TrimSpace(line) != "" {
			lines = append(lines, strings.TrimSpace(line))
		}
	}
	return lines, s.Err()
}

// download fetches a module such as example.com/mod@v1.2.3 from Go's module proxy.
func download(cache, module string) (fs.FS, error) {
	path, version, ok := strings.Cut(module, "@")
	if !ok {
		return nil, fmt.Errorf("no version")
	}
	file := filepath.Join(cache, strings.ReplaceAll(module, "/", "_")+".zip")
	if _, err := os.Stat(file); err != nil {
		url := "https://proxy.golang.org/" + escape(path) + "/@v/" + escape(version) + ".zip"
		client := &http.Client{Timeout: 10 * time.Minute}
		resp, err := client.Get(url)
		if err != nil {
			return nil, err
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			return nil, fmt.Errorf("%s: %s", url, resp.Status)
		}
		if err := os.MkdirAll(cache, 0o777); err != nil {
			return nil, err
		}
		tmp, err := os.CreateTemp(cache, "download")
		if err != nil {
			return nil, err
		}
		defer os.Remove(tmp.Name())
		if _, err := io.Copy(tmp, resp.Body); err != nil {
			return nil, err
		}
		if err := tmp.Close(); err != nil {
			return nil, err
		}
		if err := os.Rename(tmp.Name(), file); err != nil {
			return nil, err
		}
	}
	z, err := zip.OpenReader(file)
	if err != nil {
		return nil, err
	}
	return fs.Sub(z, module)
}

// escape writes capital letters as the module proxy wants them.
func escape(s string) string {
	var b strings.Builder
	for _, r := range s {
		if unicode.IsUpper(r) {
			b.WriteByte('!')
			r = unicode.ToLower(r)
		}
		b.WriteRune(r)
	}
	return b.String()
}
