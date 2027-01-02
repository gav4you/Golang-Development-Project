package checks

import (
	"os"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"testing"
)

func run(args ...string) string {
	cmd := exec.Command("go", append([]string{"test", "-count=1", "-v"}, args...)...)
	cmd.Env = append(os.Environ(), "CGO_ENABLED=1", "RUN_THE_EXAMPLES=1")
	out, _ := cmd.CombinedOutput()
	return string(out)
}

// One test hangs, and those after it never run.
func TestOneHangs(t *testing.T) {
	out := run("-timeout=2s", "./testdata/hang")
	for _, name := range []string{"TestBefore", "TestHangs", "TestAfter"} {
		t.Logf("%-10s started: %-5v passed: %v", name, strings.Contains(out, "RUN   "+name), strings.Contains(out, "PASS: "+name))
	}
	if !strings.Contains(out, "test timed out after 2s") || strings.Contains(out, "TestAfter") {
		t.Errorf("it's different now: %s", out)
	}
}

// What the race detector costs. The same work, with and without it.
func TestRace(t *testing.T) {
	seconds := func(args ...string) float64 {
		out := run(append(args, "./testdata/work")...)
		m := regexp.MustCompile(`PASS: TestWork \((\d+\.\d+)s\)`).FindStringSubmatch(out)
		if m == nil {
			t.Skipf("it needs a C compiler: %s", out)
		}
		s, _ := strconv.ParseFloat(m[1], 64)
		return s
	}
	without, with := seconds(), seconds("-race")
	t.Logf("without %.2f s, with %.2f s: %.1f times as long", without, with, with/without)
	if with < 1.5*without {
		t.Error("it costs less now")
	}
}
