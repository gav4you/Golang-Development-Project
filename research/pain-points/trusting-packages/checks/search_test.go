package checks

import (
	"encoding/json/v2"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strings"
	"testing"
	"time"
)

// Twenty tasks that programs often have, in the words in which people search.
var tasks = []string{
	"uuid", "jwt", "markdown", "retry", "decimal", "yaml", "csv", "excel", "pdf", "email",
	"cron", "cache", "rate limit", "websocket", "mysql", "sqlite", "redis", "s3", "logging", "cli",
}

const site = "https://pkg.go.dev/v1/"

// What somebody sees who searches for each of them on pkg.go.dev: how many
// other packages use the first ten results, and how old they are.
//
// It asks the site about 200 times and its answers change every day, so it only
// runs with ASK_PKG_GO_DEV=1.
func TestSearch(t *testing.T) {
	if os.Getenv("ASK_PKG_GO_DEV") == "" {
		t.Skip("it asks pkg.go.dev, with ASK_PKG_GO_DEV=1")
	}
	var all, rare, old, givenUp, mostUsedFirst int
	for _, task := range tasks {
		var found struct {
			Total int
			Items []struct {
				PackagePath, ModulePath, Version string
				ImportedByCounts                 struct{ Packages int }
			}
		}
		ask(t, "search?limit=10&q="+url.QueryEscape(task), &found)
		if len(found.Items) == 0 {
			t.Fatalf("no answer for %q", task)
		}
		var line []string
		most := 0
		for i, p := range found.Items {
			var m struct {
				CommitTime time.Time
				Deprecated bool
			}
			ask(t, "module/"+p.ModulePath, &m)
			all++
			mark := ""
			if p.ImportedByCounts.Packages < 10 {
				rare++
			}
			if time.Since(m.CommitTime) > 2*365*24*time.Hour {
				old++
				mark = " old"
			}
			if m.Deprecated {
				givenUp++
				mark = " given up"
			}
			if p.ImportedByCounts.Packages > found.Items[most].ImportedByCounts.Packages {
				most = i
			}
			line = append(line, fmt.Sprintf("%s (%d%s)", p.PackagePath, p.ImportedByCounts.Packages, mark))
		}
		if most == 0 {
			mostUsedFirst++
		}
		t.Logf("%s, %d results:\n%s", task, found.Total, strings.Join(line, "\n"))
	}
	t.Logf("of %d results, fewer than ten packages use %d, %d had no new version for two years, and %d are marked as given up", all, rare, old, givenUp)
	t.Logf("in %d of %d searches, the first result is also the most used of the ten", mostUsedFirst, len(tasks))
}

func ask(t *testing.T, what string, answer any) {
	t.Helper()
	time.Sleep(100 * time.Millisecond)
	resp, err := http.Get(site + what)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("%s: %s", what, resp.Status)
	}
	if err := json.UnmarshalRead(resp.Body, answer, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatalf("%s: %v", what, err)
	}
}
