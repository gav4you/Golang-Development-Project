package checks

import (
	"os"
	"os/exec"
	"strings"
	"testing"
)

func run(env, arg string, args ...string) (string, error) {
	cmd := exec.Command("go", append([]string{arg}, args...)...)
	if env != "" {
		cmd.Env = append(os.Environ(), env)
	}
	out, err := cmd.CombinedOutput()
	return string(out), err
}

// Four goroutines add to one number, and nobody complains.
func TestLost(t *testing.T) {
	if out, err := run("", "vet", "./testdata/race"); err != nil {
		t.Errorf("go vet finds it now: %s", out)
	}
	out, err := run("", "run", "./testdata/race")
	t.Logf("%s", out)
	if err != nil || !strings.Contains(out, "of 400000") || strings.Contains(out, "with a lock: 400000 of 400000") == false {
		t.Error(err)
	}
}

// The race detector finds it, if the program gets there and has a C compiler.
func TestDetector(t *testing.T) {
	out, err := run("CGO_ENABLED=1", "run", "-race", "./testdata/race")
	t.Logf("found: %v (%v)", strings.Contains(out, "WARNING: DATA RACE"), err)
	if !strings.Contains(out, "WARNING: DATA RACE") {
		t.Skipf("it needs a C compiler: %s", out)
	}
	out, err = run("CGO_ENABLED=1", "run", "-race", "./testdata/race", "rare")
	t.Logf("in code that doesn't run today: %v (%v)", strings.Contains(out, "WARNING: DATA RACE"), err)
	if strings.Contains(out, "WARNING: DATA RACE") {
		t.Error("it finds that, too")
	}
	out, err = run("CGO_ENABLED=0", "run", "-race", "./testdata/race")
	t.Logf("without C: %s", strings.TrimSpace(out))
	if err == nil {
		t.Error("it works without C now")
	}
}

// Two goroutines that write to one map end the whole program, and recover
// doesn't help.
func TestMap(t *testing.T) {
	out, err := run("", "run", "./testdata/race", "map")
	t.Logf("%.60s", out)
	if err == nil || !strings.Contains(out, "fatal error: concurrent map") || strings.Contains(out, "recovered") {
		t.Errorf("it goes on: %v", err)
	}
}
