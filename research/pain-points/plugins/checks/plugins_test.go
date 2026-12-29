package checks

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func run(env []string, args ...string) (string, error) {
	cmd := exec.Command(args[0], args[1:]...)
	cmd.Env = append(os.Environ(), env...)
	out, err := cmd.CombinedOutput()
	return strings.TrimSpace(string(out)), err
}

// On which of the systems that Go builds for can a program load a plugin?
func TestSystems(t *testing.T) {
	out, err := exec.Command("go", "tool", "dist", "list", "-json").Output()
	if err != nil {
		t.Fatal(err)
	}
	var systems []struct {
		GOOS, GOARCH string
		FirstClass   bool
	}
	if err := json.Unmarshal(out, &systems); err != nil {
		t.Fatal(err)
	}
	var mu sync.Mutex
	var wg sync.WaitGroup
	can, cannot, first := []string{}, 0, []string{}
	room := make(chan bool, 4)
	for _, s := range systems {
		wg.Go(func() {
			room <- true
			defer func() { <-room }()
			// -n only says what it would do, so this needs no C compiler for that system.
			out, err := run([]string{"GOOS=" + s.GOOS, "GOARCH=" + s.GOARCH, "CGO_ENABLED=1"},
				"go", "build", "-n", "-buildmode=plugin", "-o", os.DevNull, "./testdata/greeting")
			mu.Lock()
			defer mu.Unlock()
			switch {
			case err == nil:
				can = append(can, s.GOOS+"/"+s.GOARCH)
			case strings.Contains(out, "not supported"):
				cannot++
				if s.FirstClass {
					first = append(first, s.GOOS+"/"+s.GOARCH)
				}
			default:
				t.Errorf("%s/%s: %s", s.GOOS, s.GOARCH, out)
			}
		})
	}
	wg.Wait()
	t.Logf("%d of %d systems can: %s", len(can), len(systems), strings.Join(can, " "))
	t.Logf("of those that the Go team supports first, these can't: %s", strings.Join(first, " "))
	if len(can)+cannot != len(systems) || !strings.Contains(strings.Join(first, " "), "windows/amd64") {
		t.Error("it's different now")
	}
}

// A plugin that was built with one other flag is refused.
func TestSameFlags(t *testing.T) {
	dir := t.TempDir()
	env := []string{"CGO_ENABLED=1"}
	build := func(name string, args ...string) string {
		file := filepath.Join(dir, name)
		if out, err := run(env, append(append([]string{"go", "build"}, args...), "-o", file, "./testdata/"+strings.TrimPrefix(name, "other-"))...); err != nil {
			t.Skipf("it needs a C compiler and a system that can: %s", out)
		}
		return file
	}
	program := build("program")
	for name, args := range map[string][]string{
		"greeting":       {"-buildmode=plugin"},
		"other-greeting": {"-buildmode=plugin", "-trimpath"},
	} {
		out, err := run(nil, program, build(name, args...))
		t.Logf("%s: %s %v", strings.Join(args, " "), out, err)
		if (err == nil) != (name == "greeting") {
			t.Error("it's different now")
		}
	}
}
