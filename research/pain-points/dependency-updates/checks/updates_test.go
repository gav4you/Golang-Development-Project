package checks

import (
	"archive/zip"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// A version of a module, as a folder of modules for the go command.
type version struct {
	module, number string
	age            time.Duration
	files          map[string]string
}

const day = 24 * time.Hour

var published = []version{
	{"example.com/lib", "v1.0.0", 400 * day, map[string]string{"go.mod": "module example.com/lib\n\ngo 1.27\n", "lib.go": "package lib\n\nconst Version = 0\n"}},
	{"example.com/lib", "v1.0.1", time.Minute, map[string]string{"go.mod": "module example.com/lib\n\ngo 1.27\n", "lib.go": "package lib\n\nconst Version = 1\n"}},
	{"example.com/app", "v1.0.0", 300 * day, map[string]string{
		"go.mod": "module example.com/app\n\ngo 1.27\n\nrequire example.com/lib v1.0.0\n", "app.go": "package app\n\nimport \"example.com/lib\"\n\nconst Version = lib.Version\n"}},
	{"example.com/heavy", "v1.0.0", 400 * day, map[string]string{"go.mod": "module example.com/heavy\n\ngo 1.27\n", "heavy.go": "package heavy\n"}},
	{"example.com/tools", "v1.0.0", 300 * day, map[string]string{
		"go.mod":         "module example.com/tools\n\ngo 1.27\n\nrequire example.com/heavy v1.0.0\n",
		"small/small.go": "package small\n",
		"large/large.go": "package large\n\nimport _ \"example.com/heavy\"\n"}},
}

// An empty project whose modules come from that folder.
func project(t *testing.T) func(args ...string) string {
	t.Helper()
	proxy, dir := t.TempDir(), t.TempDir()
	write := func(name, text string) {
		if err := os.MkdirAll(filepath.Dir(name), 0o755); err != nil {
			t.Fatal(err)
		}
		f, err := os.OpenFile(name, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
		if err != nil {
			t.Fatal(err)
		}
		defer f.Close()
		if _, err := f.WriteString(text); err != nil {
			t.Fatal(err)
		}
	}
	for _, v := range published {
		at := filepath.Join(proxy, v.module, "@v")
		write(filepath.Join(at, "list"), v.number+"\n")
		write(filepath.Join(at, v.number+".info"), fmt.Sprintf(`{"Version":%q,"Time":%q}`, v.number, time.Now().Add(-v.age).UTC().Format(time.RFC3339)))
		write(filepath.Join(at, v.number+".mod"), v.files["go.mod"])
		var packed strings.Builder
		z := zip.NewWriter(&packed)
		for name, text := range v.files {
			f, err := z.Create(v.module + "@" + v.number + "/" + name)
			if err != nil {
				t.Fatal(err)
			}
			fmt.Fprint(f, text)
		}
		if err := z.Close(); err != nil {
			t.Fatal(err)
		}
		write(filepath.Join(at, v.number+".zip"), packed.String())
	}
	write(filepath.Join(dir, "go.mod"), "module mine\n\ngo 1.27\n")
	return func(args ...string) string {
		cmd := exec.Command("go", args...)
		cmd.Dir = dir
		cmd.Env = append(os.Environ(), "GOPROXY=file://"+filepath.ToSlash(proxy), "GOSUMDB=off", "GOFLAGS=-modcacherw",
			"GOMODCACHE="+filepath.Join(proxy, "cache"), "GOWORK=off", "GOTOOLCHAIN=local")
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Errorf("go %s: %v\n%s", strings.Join(args, " "), err, out)
		}
		return strings.TrimSpace(string(out))
	}
}

// go get takes a version that is a minute old, and says nothing about its age.
func TestNewestVersion(t *testing.T) {
	run := project(t)
	out := run("get", "example.com/lib")
	t.Logf("go get example.com/lib: %s", out)
	if !strings.Contains(out, "v1.0.1") {
		t.Error("it waits now")
	}
}

// Asking for a newer app also changes what the app needs.
func TestOthersChangeToo(t *testing.T) {
	run := project(t)
	t.Logf("go get example.com/app:    %s", run("get", "example.com/app"))
	out := run("get", "-u", "example.com/app")
	t.Logf("go get -u example.com/app: %s", out)
	if !strings.Contains(out, "upgraded example.com/lib v1.0.0 => v1.0.1") {
		t.Error("it leaves the others alone now")
	}
}

// A program that uses one small package of a module. Another package of the
// same module needs something heavy.
func TestOnePackage(t *testing.T) {
	run := project(t)
	run("get", "example.com/tools/small")
	t.Logf("in go.mod and what it leads to: %s", strings.ReplaceAll(run("list", "-m", "all"), "\n", ", "))
	t.Logf("in a program with that package: %s", strings.ReplaceAll(run("list", "-deps", "example.com/tools/small"), "\n", ", "))
	if !strings.Contains(run("list", "-m", "all"), "example.com/heavy") {
		t.Error("the heavy one isn't in the list any more")
	}
}
