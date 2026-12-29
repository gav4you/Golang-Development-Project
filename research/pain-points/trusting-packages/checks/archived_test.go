package checks

import (
	"bytes"
	"encoding/json/v2"
	"fmt"
	"io"
	"maps"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
	"unicode"
)

// How many of the 50 popular projects name a module whose repository was
// archived, which means that its owner has closed it. deps.dev knows that for
// most modules.
func TestArchived(t *testing.T) {
	if os.Getenv("ASK_THE_INTERNET") == "" {
		t.Skip("it asks proxy.golang.org and deps.dev, with ASK_THE_INTERNET=1")
	}
	list, err := os.ReadFile("../../popular-code/projects.txt")
	if err != nil {
		t.Fatal(err)
	}
	var projects []string
	for line := range strings.Lines(string(list)) {
		if line, _, _ = strings.Cut(line, "#"); strings.TrimSpace(line) != "" {
			projects = append(projects, strings.TrimSpace(line))
		}
	}

	// The modules that each project names itself.
	needs := make([][]string, len(projects))
	each(len(projects), func(i int) (err error) {
		needs[i], err = named(projects[i], filepath.Join(t.TempDir(), "go.mod"))
		return err
	}, t)
	users := map[string]int{}
	for _, modules := range needs {
		for _, m := range modules {
			users[m]++
		}
	}
	modules := slices.Sorted(maps.Keys(users))
	repositories := repositoriesOf(t, modules)
	archived := archivedOf(t, slices.Compact(slices.Sorted(maps.Values(repositories))))

	places, closed, unknown, with := 0, 0, 0, 0
	closedUsers := map[string]int{}
	for _, modules := range needs {
		found := false
		for _, m := range modules {
			places++
			switch is, ok := archived[repositories[m]]; {
			case !ok:
				unknown++
			case is:
				closed++
				found = true
				path, _, _ := strings.Cut(m, "@")
				closedUsers[path]++
			}
		}
		if found {
			with++
		}
	}
	t.Logf("the %d projects name %d modules; %d times the module is archived, %d times deps.dev doesn't know", len(projects), places, closed, unknown)
	t.Logf("%d projects name at least one archived module", with)
	names := slices.SortedFunc(maps.Keys(closedUsers), func(a, b string) int {
		return 2*(closedUsers[b]-closedUsers[a]) + strings.Compare(a, b)
	})
	// Go only knows what the owner has written into a last version.
	marked := make([]module, len(names))
	each(len(names), func(i int) error { return ask("module/"+names[i], &marked[i]) }, t)
	told := 0
	for i, name := range names {
		line := fmt.Sprintf("%3d %s", closedUsers[name], name)
		if marked[i].Deprecated {
			told++
			line += ", marked as given up"
		}
		t.Log(line)
	}
	t.Logf("%d of the %d archived modules are marked as given up on pkg.go.dev", told, len(names))
	if with == 0 {
		t.Error("none")
	}
}

// named gives the modules, as path@version, that a project's go.mod names and
// that aren't marked as needed only by others.
func named(project, file string) ([]string, error) {
	path, version, _ := strings.Cut(project, "@")
	resp, err := http.Get("https://proxy.golang.org/" + escape(path) + "/@v/" + escape(version) + ".mod")
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	text, err := io.ReadAll(resp.Body)
	if err != nil || resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%s: %s %v", project, resp.Status, err)
	}
	if err := os.WriteFile(file, text, 0o644); err != nil {
		return nil, err
	}
	out, err := exec.Command("go", "mod", "edit", "-json", file).Output()
	if err != nil {
		return nil, err
	}
	var mod struct {
		Require []struct {
			Path, Version string
			Indirect      bool
		}
	}
	if err := json.Unmarshal(out, &mod); err != nil {
		return nil, err
	}
	var modules []string
	for _, r := range mod.Require {
		if !r.Indirect {
			modules = append(modules, r.Path+"@"+r.Version)
		}
	}
	return modules, nil
}

type key struct {
	System  string `json:"system,omitempty"`
	Name    string `json:"name,omitempty"`
	Version string `json:"version,omitempty"`
	ID      string `json:"id,omitempty"`
}

// repositoriesOf says in which repository each module is, such as
// github.com/dgrijalva/jwt-go.
func repositoriesOf(t *testing.T, modules []string) map[string]string {
	t.Helper()
	repositories := map[string]string{}
	onGitHub := regexp.MustCompile(`^github\.com/[^/@]+/[^/@]+`)
	// https://labix.org/gopkg.in says where these are.
	short := regexp.MustCompile(`^gopkg\.in/(?:([^/@]+)/)?([^/@]+)\.v\d+`)
	type request struct {
		VersionKey key `json:"versionKey"`
	}
	var requests []request
	for _, m := range modules {
		if repository := onGitHub.FindString(m); repository != "" {
			repositories[m] = strings.ToLower(repository)
		} else if s := short.FindStringSubmatch(m); s != nil {
			if s[1] == "" {
				s[1] = "go-" + s[2]
			}
			repositories[m] = "github.com/" + strings.ToLower(s[1]+"/"+s[2])
		} else {
			name, version, _ := strings.Cut(m, "@")
			requests = append(requests, request{key{System: "GO", Name: name, Version: version}})
		}
	}
	type response struct {
		Request request
		Version struct {
			RelatedProjects []struct {
				ProjectKey   key
				RelationType string
			}
		}
	}
	for _, r := range post[response](t, "versionbatch", requests) {
		for _, p := range r.Version.RelatedProjects {
			if p.RelationType == "SOURCE_REPO" {
				repositories[r.Request.VersionKey.Name+"@"+r.Request.VersionKey.Version] = p.ProjectKey.ID
			}
		}
	}
	return repositories
}

// archivedOf says for the repositories that deps.dev has looked at whether they
// are archived.
func archivedOf(t *testing.T, repositories []string) map[string]bool {
	t.Helper()
	type request struct {
		ProjectKey key `json:"projectKey"`
	}
	type response struct {
		Request request
		Project struct {
			Scorecard struct {
				Checks []struct{ Name, Reason string }
			}
		}
	}
	var requests []request
	for _, id := range repositories {
		requests = append(requests, request{key{ID: id}})
	}
	archived := map[string]bool{}
	for _, r := range post[response](t, "projectbatch", requests) {
		for _, c := range r.Project.Scorecard.Checks {
			if c.Name == "Maintained" {
				archived[r.Request.ProjectKey.ID] = strings.Contains(c.Reason, "archived")
			}
		}
	}
	return archived
}

// post asks deps.dev many questions at once. The answers come in pages.
func post[Response any](t *testing.T, what string, requests any) (all []Response) {
	t.Helper()
	question := map[string]any{"requests": requests}
	for {
		body, err := json.Marshal(question)
		if err != nil {
			t.Fatal(err)
		}
		resp, err := http.Post("https://api.deps.dev/v3alpha/"+what, "application/json", bytes.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		var answer struct {
			Responses     []Response
			NextPageToken string
		}
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("%s: %s", what, resp.Status)
		}
		err = json.UnmarshalRead(resp.Body, &answer, json.MatchCaseInsensitiveNames(true))
		resp.Body.Close()
		if err != nil {
			t.Fatal(err)
		}
		all = append(all, answer.Responses...)
		if answer.NextPageToken == "" {
			return all
		}
		question["pageToken"] = answer.NextPageToken
	}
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
