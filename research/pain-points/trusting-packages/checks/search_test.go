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

type result struct {
	PackagePath, ModulePath string
	ImportedByCounts        struct{ Packages int }

	// Of its module. Empty if the site had no answer.
	CommitTime time.Time
	Deprecated bool
}

// What somebody sees who searches for each of them on pkg.go.dev: how many
// other packages use the first ten results, and how old they are.
//
// It asks the site about 200 times and its answers change every day, so it only
// runs with ASK_PKG_GO_DEV=1.
func TestSearch(t *testing.T) {
	if os.Getenv("ASK_PKG_GO_DEV") == "" {
		t.Skip("it asks pkg.go.dev, with ASK_PKG_GO_DEV=1")
	}
	found := make([]struct {
		Total int
		Items []result
	}, len(tasks))
	var wait sync.WaitGroup
	atOnce := make(chan bool, 4)
	for i, task := range tasks {
		wait.Go(func() {
			atOnce <- true
			defer func() { <-atOnce }()
			if err := ask("search?limit=10&q="+url.QueryEscape(task), &found[i]); err != nil {
				t.Error(err)
			}
			for j := range found[i].Items {
				if err := ask("module/"+found[i].Items[j].ModulePath, &found[i].Items[j]); err != nil {
					t.Log(err)
				}
			}
		})
	}
	wait.Wait()

	var all, rare, old, givenUp, unknown, mostUsedFirst int
	for i, task := range tasks {
		if len(found[i].Items) == 0 {
			t.Errorf("%s: no results", task)
			continue
		}
		var lines []string
		most := 0
		for j, p := range found[i].Items {
			n := p.ImportedByCounts.Packages
			line := fmt.Sprintf("%7d %s", n, p.PackagePath)
			all++
			if n < 10 {
				rare++
			}
			switch age := time.Since(p.CommitTime); {
			case p.CommitTime.IsZero():
				unknown++
				line += ", age unknown"
			case age > 2*years:
				old++
				line += fmt.Sprintf(", %d years old", age/years)
			}
			if p.Deprecated {
				givenUp++
				line += ", given up"
			}
			if n > found[i].Items[most].ImportedByCounts.Packages {
				most = j
			}
			lines = append(lines, line)
		}
		if most == 0 {
			mostUsedFirst++
		}
		t.Logf("%s, %d results\n%s", task, found[i].Total, strings.Join(lines, "\n"))
	}
	t.Logf("of the first %d results, %d are used by fewer than ten packages, %d had no new version for two years, and %d are marked as given up; the age of %d is unknown", all, rare, old, givenUp, unknown)
	t.Logf("in %d of %d searches, the first result is also the most used of the ten", mostUsedFirst, len(tasks))
}

// The site sometimes answers with an error, or that it has too much to do. Then
// it's asked again, a little later each time.
func ask(what string, answer any) (err error) {
	for wait := range 5 {
		time.Sleep(time.Duration(wait*wait) * 2 * time.Second)
		if err = askOnce(what, answer); err == nil {
			return nil
		}
	}
	return err
}

func askOnce(what string, answer any) error {
	client := http.Client{Timeout: 20 * time.Second}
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
