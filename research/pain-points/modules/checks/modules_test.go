package checks

import (
	"archive/zip"
	"bytes"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

// The modules that our own server has: a library with two main versions, and a
// program whose go.mod puts a repaired copy in the place of the library.
var published = map[string]map[string]string{
	"example.com/lib@v1.0.0":    {"go.mod": "module example.com/lib\n\ngo 1.27\n", "lib.go": "package lib\n"},
	"example.com/lib/v2@v2.0.0": {"go.mod": "module example.com/lib/v2\n\ngo 1.27\n", "lib.go": "package lib\n"},
	"example.com/tool@v1.0.0": {
		"go.mod":     "module example.com/tool\n\ngo 1.27\n\nrequire example.com/lib v1.0.0\n\nreplace example.com/lib => ./repaired\n",
		"main.go":    "package main\n\nimport _ \"example.com/lib\"\n\nfunc main() {}\n",
		"repaired/a": "",
	},
	"example.com/plain@v1.0.0": { // the control
		"go.mod":  "module example.com/plain\n\ngo 1.27\n\nrequire example.com/lib v1.0.0\n",
		"main.go": "package main\n\nimport _ \"example.com/lib\"\n\nfunc main() {}\n",
	},
}

// A server for modules that writes down what it's asked for.
type server struct {
	mu    sync.Mutex
	asked []string
}

func (s *server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	s.asked = append(s.asked, r.URL.Path)
	s.mu.Unlock()
	path, file, ok := strings.Cut(strings.TrimPrefix(r.URL.Path, "/"), "/@v/")
	for name, files := range published {
		module, version, _ := strings.Cut(name, "@")
		if !ok || module != path {
			continue
		}
		switch file {
		case "list":
			fmt.Fprintln(w, version)
			return
		case version + ".info":
			fmt.Fprintf(w, `{"Version":%q,"Time":"2026-01-01T00:00:00Z"}`, version)
			return
		case version + ".mod":
			fmt.Fprint(w, files["go.mod"])
			return
		case version + ".zip":
			var packed bytes.Buffer
			z := zip.NewWriter(&packed)
			for name, text := range files {
				if f, err := z.Create(module + "@" + version + "/" + name); err == nil {
					fmt.Fprint(f, text)
				}
			}
			z.Close()
			w.Write(packed.Bytes())
			return
		}
	}
	http.NotFound(w, r)
}

// An empty project whose modules come from that server, and from nowhere else.
func project(t *testing.T, env ...string) (dir string, s *server, run func(args ...string) (string, error)) {
	t.Helper()
	s, dir = &server{}, t.TempDir()
	web := httptest.NewServer(s)
	t.Cleanup(web.Close)
	if err := os.WriteFile(filepath.Join(dir, "go.mod"), []byte("module mine\n\ngo 1.27\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	cache := t.TempDir()
	return dir, s, func(args ...string) (string, error) {
		cmd := exec.Command("go", args...)
		cmd.Dir = dir
		cmd.Env = append(append(os.Environ(), "GOPROXY="+web.URL, "GONOPROXY=", "GOPRIVATE=", "GOSUMDB=off", "GOFLAGS=-modcacherw", "GOMODCACHE="+cache, "GOBIN="+cache, "GOWORK=off", "GOTOOLCHAIN=local",
			"HTTPS_PROXY=http://127.0.0.1:9", "HTTP_PROXY=http://127.0.0.1:9", "NO_PROXY=127.0.0.1"), env...)
		out, err := cmd.CombinedOutput()
		return strings.TrimSpace(strings.ReplaceAll(string(out), web.URL, "the server")), err
	}
}

// Whoever asks for a library gets version 1, and nobody says that there's a
// version 2.
func TestMajorVersion(t *testing.T) {
	dir, _, run := project(t)
	out, err := run("get", "example.com/lib")
	t.Logf("go get example.com/lib: %s %v", out, err)
	if strings.Contains(out, "v2") || !strings.Contains(out, "v1.0.0") {
		t.Error("it says so now")
	}
	if err := os.WriteFile(filepath.Join(dir, "a.go"), []byte("package mine\n\nimport _ \"example.com/lib\"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	out, err = run("list", "-m", "-u", "all")
	t.Logf("go list -m -u all: %s %v", strings.ReplaceAll(out, "\n", ", "), err)
	if strings.Contains(out, "v2") {
		t.Error("it says so now")
	}
	out, err = run("get", "example.com/lib/v2") // the control: it's there
	t.Logf("go get example.com/lib/v2: %s %v", out, err)
	if !strings.Contains(out, "v2.0.0") {
		t.Error("version 2 is missing")
	}
}

// A program whose go.mod replaces a module can't be installed by its name.
func TestInstall(t *testing.T) {
	_, _, run := project(t)
	out, err := run("install", "example.com/plain@latest")
	t.Logf("go install example.com/plain@latest: %s %v", out, err)
	if err != nil {
		t.Error("the control fails")
	}
	out, err = run("install", "example.com/tool@latest")
	t.Logf("go install example.com/tool@latest: %s %v", out, err)
	if err == nil {
		t.Error("it's installed now")
	}
}

// Two packages of one project that need each other.
func TestCycle(t *testing.T) {
	dir, _, run := project(t)
	for name, text := range map[string]string{
		"users/a.go":  "package users\n\nimport _ \"mine/orders\"\n",
		"orders/a.go": "package orders\n\nimport _ \"mine/users\"\n",
	} {
		if err := os.MkdirAll(filepath.Join(dir, filepath.Dir(name)), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(dir, name), []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	out, err := run("build", "./...")
	t.Logf("go build ./...: %s %v", out, err)
	if err == nil {
		t.Error("it builds now")
	}
}

// The name of a private module goes to the public server, unless a setting
// forbids it.
func TestPrivateName(t *testing.T) {
	for _, setting := range []string{"GOPRIVATE=", "GOPRIVATE=git.company.example"} {
		_, s, run := project(t, setting)
		_, err := run("get", "git.company.example/secret-project")
		t.Logf("%s: the server was asked for %q (%v)", setting, s.asked, err)
		if told := len(s.asked) > 0; told != strings.HasSuffix(setting, "=") {
			t.Error("it's different now")
		}
	}
}
