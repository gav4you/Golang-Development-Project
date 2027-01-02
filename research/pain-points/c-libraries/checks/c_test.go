package checks

import (
	"os"
	"os/exec"
	"strings"
	"testing"
)

func run(env []string, args ...string) (string, error) {
	cmd := exec.Command("go", args...)
	cmd.Env = append(os.Environ(), env...)
	out, err := cmd.CombinedOutput()
	return strings.TrimSpace(string(out)), err
}

// A program that calls one function of a C library, built in three ways.
func TestBuild(t *testing.T) {
	const program = "./testdata/root"
	if out, err := run([]string{"CGO_ENABLED=1"}, "run", program); err != nil {
		t.Skipf("it needs a C compiler: %s", out)
	} else {
		t.Logf("with a C compiler: %s", out)
	}
	for what, env := range map[string][]string{
		"without one":             {"CGO_ENABLED=1", "CC=/there/is/none"},
		"for Windows, from Linux": {"GOOS=windows", "GOARCH=amd64"},
		"for a small container":   {"CGO_ENABLED=0"},
	} {
		out, err := run(env, "build", "-o", os.DevNull, program)
		t.Logf("%s: %s", what, out)
		if err == nil {
			t.Errorf("%s: it builds now", what)
		}
	}
}

// The rules for pointers are checked while the program runs, and not before.
func TestPointers(t *testing.T) {
	if out, err := run(nil, "vet", "./testdata/pointer"); err != nil {
		t.Logf("go vet: %s", out)
	}
	out, err := run([]string{"CGO_ENABLED=1"}, "run", "./testdata/pointer")
	t.Logf("%.200s", out)
	if err == nil || !strings.Contains(out, "panic") {
		t.Errorf("no panic: %v", err)
	}
}

// What a call costs.
func TestCall(t *testing.T) {
	out, err := run([]string{"CGO_ENABLED=1"}, "run", "./testdata/call")
	t.Logf("%s", out)
	if err != nil {
		t.Error(err)
	}
}
