package checks

import (
	"encoding/json"
	"fmt"
	"io"
	"maps"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"
	"unicode"
)

// How many of the modules that the 50 popular projects name have a newer main
// version. It lives at another address, so no command of Go says so.
func TestNewerMajorVersion(t *testing.T) {
	if os.Getenv("ASK_THE_INTERNET") == "" {
		t.Skip("it asks proxy.golang.org, with ASK_THE_INTERNET=1")
	}
	projects := popular(t)
	needs := make([][]string, len(projects))
	each(len(projects), func(i int) error {
		mod, err := read(projects[i], filepath.Join(t.TempDir(), "go.mod"))
		for _, r := range mod.Require {
			if !r.Indirect {
				needs[i] = append(needs[i], r.Path)
			}
		}
		return err
	}, t)
	users := map[string]int{}
	for _, modules := range needs {
		for _, m := range modules {
			users[m]++
		}
	}

	modules := slices.Sorted(maps.Keys(users))
	newer := make([]string, len(modules))
	each(len(modules), func(i int) error {
		for _, step := range []int{1, 2} {
			next := after(modules[i], step)
			body, status, err := get(escape(next) + "/@latest")
			if err != nil {
				return err
			}
			var latest struct{ Version string }
			if status == http.StatusOK && json.Unmarshal(body, &latest) == nil && !strings.Contains(latest.Version, "-") {
				newer[i] = next + " " + latest.Version
			}
		}
		return nil
	}, t)

	with, places, all := 0, 0, 0
	var lines []string
	for i, m := range modules {
		all += users[m]
		if newer[i] != "" {
			with++
			places += users[m]
			lines = append(lines, fmt.Sprintf("%3d %s, and there is %s", users[m], m, newer[i]))
		}
	}
	slices.SortStableFunc(lines, func(a, b string) int { return strings.Compare(b[:3], a[:3]) })
	for _, line := range lines {
		t.Log(line)
	}
	t.Logf("%d of %d modules have a newer main version, in %d of %d places", with, len(modules), places, all)
	projectsWith := 0
	for _, modules := range needs {
		if slices.ContainsFunc(modules, func(m string) bool {
			i, _ := slices.BinarySearch(slices.Sorted(maps.Keys(users)), m)
			return newer[i] != ""
		}) {
			projectsWith++
		}
	}
	t.Logf("%d of %d projects name at least one of them", projectsWith, len(projects))
	if with == 0 {
		t.Error("none")
	}
}

var (
	slash  = regexp.MustCompile(`^(.*)/v(\d+)$`)
	dotted = regexp.MustCompile(`^(gopkg\.in/.*)\.v(\d+)$`)
)

// after gives the address of the same module some main versions later.
func after(module string, step int) string {
	for form, r := range map[string]*regexp.Regexp{"%s/v%d": slash, "%s.v%d": dotted} {
		if m := r.FindStringSubmatch(module); m != nil {
			n, _ := strconv.Atoi(m[2])
			return fmt.Sprintf(form, m[1], n+step)
		}
	}
	return fmt.Sprintf("%s/v%d", module, 1+step)
}

func TestAfter(t *testing.T) {
	for module, want := range map[string]string{
		"example.com/a": "example.com/a/v2", "example.com/a/v2": "example.com/a/v3", "example.com/v9/a": "example.com/v9/a/v2", "gopkg.in/yaml.v3": "gopkg.in/yaml.v4",
	} {
		if got := after(module, 1); got != want {
			t.Errorf("%s: %s, want %s", module, got, want)
		}
	}
}

// How many of the projects have a line in their go.mod because of which
// go install refuses their programs.
func TestRefusedPrograms(t *testing.T) {
	if os.Getenv("ASK_THE_INTERNET") == "" {
		t.Skip("it asks proxy.golang.org, with ASK_THE_INTERNET=1")
	}
	projects := popular(t)
	mods := make([]mod, len(projects))
	each(len(projects), func(i int) (err error) {
		mods[i], err = read(projects[i], filepath.Join(t.TempDir(), "go.mod"))
		return err
	}, t)
	refused := 0
	for i, m := range mods {
		if len(m.Replace) > 0 || len(m.Exclude) > 0 {
			refused++
			t.Logf("%s: %d replace, %d exclude", projects[i], len(m.Replace), len(m.Exclude))
		}
	}
	t.Logf("go install refuses the programs of %d of %d projects", refused, len(projects))
}

// popular gives the 50 projects, as path@version.
func popular(t *testing.T) (projects []string) {
	t.Helper()
	list, err := os.ReadFile("../../popular-code/projects.txt")
	if err != nil {
		t.Fatal(err)
	}
	for line := range strings.Lines(string(list)) {
		if line, _, _ = strings.Cut(line, "#"); strings.TrimSpace(line) != "" {
			projects = append(projects, strings.TrimSpace(line))
		}
	}
	return projects
}

type mod struct {
	Require []struct {
		Path     string
		Indirect bool
	}
	Replace, Exclude []any
}

// read gives the go.mod of a project.
func read(project, file string) (m mod, err error) {
	path, version, _ := strings.Cut(project, "@")
	text, status, err := get(escape(path) + "/@v/" + escape(version) + ".mod")
	if err != nil || status != http.StatusOK {
		return m, fmt.Errorf("%s: %d %v", project, status, err)
	}
	if err := os.WriteFile(file, text, 0o644); err != nil {
		return m, err
	}
	out, err := exec.Command("go", "mod", "edit", "-json", file).Output()
	if err != nil {
		return m, err
	}
	return m, json.Unmarshal(out, &m)
}

// get asks Go's server for modules only for what it has already.
func get(what string) (body []byte, status int, err error) {
	for wait := range 4 {
		time.Sleep(time.Duration(wait*wait) * time.Second)
		var req *http.Request
		if req, err = http.NewRequest("GET", "https://proxy.golang.org/"+what, nil); err != nil {
			return nil, 0, err
		}
		req.Header.Set("Disable-Module-Fetch", "true")
		var resp *http.Response
		if resp, err = client.Do(req); err != nil {
			continue
		}
		body, err = io.ReadAll(resp.Body)
		resp.Body.Close()
		if status = resp.StatusCode; err == nil && status != http.StatusTooManyRequests && status < 500 {
			return body, status, nil
		}
	}
	return body, status, err
}

var client = &http.Client{Timeout: 30 * time.Second}

func each(n int, do func(i int) error, t *testing.T) {
	t.Helper()
	atOnce := make(chan bool, 8)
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

// escape writes capital letters as the server wants them.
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
