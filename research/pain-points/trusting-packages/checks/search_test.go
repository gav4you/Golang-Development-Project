package checks

import (
	"encoding/json/v2"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"
	"time"
)

// Twenty tasks that programs often have, in the words in which people search.
var tasks = []string{
	"uuid", "jwt", "markdown", "retry", "decimal", "yaml", "csv", "excel", "pdf", "email",
	"cron", "cache", "rate limit", "websocket", "mysql", "sqlite", "redis", "s3", "logging", "cli",
}

const (
	site  = "https://pkg.go.dev/v1/"
	years = 365 * 24 * time.Hour
)

type search struct {
	Items []struct {
		PackagePath, ModulePath string
		ImportedByCounts        struct{ Packages int }
	}
}

type module struct {
	CommitTime time.Time
	Deprecated bool
	holes      struct {
		Items []struct{ ID, FixedVersion string }
	}
}

// What somebody sees who searches for each of them on pkg.go.dev: how many
// other packages use the first ten results, how old they are, and whether the
// site knows of a hole in them that nobody has repaired.
//
// It asks the site about 350 times and its answers change every day, so it only
// runs with ASK_THE_INTERNET=1. That takes some minutes.
func TestSearch(t *testing.T) {
	if os.Getenv("ASK_THE_INTERNET") == "" {
		t.Skip("it asks pkg.go.dev, with ASK_THE_INTERNET=1")
	}
	found := make([]search, len(tasks))
	each(len(tasks), func(i int) error {
		return ask("search?limit=10&q="+url.QueryEscape(tasks[i]), &found[i])
	}, t)
	modules := map[string]*module{}
	var paths []string
	for _, f := range found {
		for _, p := range f.Items {
			if modules[p.ModulePath] == nil {
				modules[p.ModulePath] = new(module)
				paths = append(paths, p.ModulePath)
			}
		}
	}
	each(len(paths), func(i int) error { return ask("module/"+paths[i], modules[paths[i]]) }, t)
	each(len(paths), func(i int) error {
		return ask("vulns/"+paths[i]+"?module="+url.QueryEscape(paths[i]), &modules[paths[i]].holes)
	}, t)

	var all, rare, old, givenUp, open, mostUsedFirst int
	for i, task := range tasks {
		var lines []string
		most := 0
		for j, p := range found[i].Items {
			n, m := p.ImportedByCounts.Packages, modules[p.ModulePath]
			line := fmt.Sprintf("%7d %s", n, p.PackagePath)
			all++
			if n < 10 {
				rare++
			}
			if age := time.Since(m.CommitTime); age > 2*years {
				old++
				line += fmt.Sprintf(", %d years old", age/years)
			}
			if m.Deprecated {
				givenUp++
				line += ", marked as given up"
			}
			for _, hole := range m.holes.Items {
				if hole.FixedVersion == "" {
					open++
					line += ", hole without a repair: " + hole.ID
					break
				}
			}
			if n > found[i].Items[most].ImportedByCounts.Packages {
				most = j
			}
			lines = append(lines, line)
		}
		if most == 0 {
			mostUsedFirst++
		}
		t.Logf("%s\n%s", task, strings.Join(lines, "\n"))
	}
	t.Logf("of the first %d results, %d are used by fewer than ten packages, %d had no new version for two years, %d are marked as given up, and %d have a known hole without a repair", all, rare, old, givenUp, open)
	t.Logf("in %d of %d searches, the first result is also the most used of the ten", mostUsedFirst, len(tasks))
}

// each does something n times, three of them at the same time.
func each(n int, do func(i int) error, t *testing.T) {
	t.Helper()
	atOnce := make(chan bool, 3)
	var wait sync.WaitGroup
	for i := range n {
		wait.Go(func() {
			atOnce <- true
			defer func() { <-atOnce }()
			if err := do(i); err != nil {
				t.Error(err)
			}
		})
	}
	wait.Wait()
}

// The site sometimes answers with an error, or that it has too much to do. Then
// it's asked again, a little later each time.
func ask(what string, answer any) (err error) {
	for wait := range 6 {
		time.Sleep(time.Duration(wait*wait) * time.Second)
		if err = askOnce(what, answer); err == nil {
			return nil
		}
	}
	return err
}

func askOnce(what string, answer any) error {
	client := http.Client{Timeout: 30 * time.Second}
	resp, err := client.Get(site + what)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%s: %s", what, resp.Status)
	}
	return json.UnmarshalRead(resp.Body, answer, json.MatchCaseInsensitiveNames(true))
}
