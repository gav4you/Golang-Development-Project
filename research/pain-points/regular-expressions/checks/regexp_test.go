package checks

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"time"
)

// Patterns that work in JavaScript, Python, Java, PHP and C#. The first one
// works in Go, too.
func TestWhatGoRefuses(t *testing.T) {
	for _, c := range []struct {
		what, pattern string
		can           bool
	}{
		{"a word", `\b[a-z]+\b`, true},
		{"a price without its sign (lookbehind)", `(?<=€)\d+`, false},
		{"a password with a digit in it (lookahead)", `^(?=.*\d).{8,}$`, false},
		{"a word that isn't followed by a dot (negative lookahead)", `\w+(?!\.)`, false},
		{"the same word twice (backreference)", `\b(\w+) \1\b`, false},
	} {
		_, err := regexp.Compile(c.pattern)
		t.Logf("%-58s %-18s %v", c.what, c.pattern, err)
		if c.can != (err == nil) {
			t.Errorf("%s: %v", c.pattern, err)
		}
	}
}

// A mistake in a pattern is found when the program runs, and stops it.
func TestVetSaysNothing(t *testing.T) {
	out, err := exec.Command("go", "vet", "./testdata/pattern").CombinedOutput()
	if err != nil {
		t.Errorf("go vet finds it now: %s", out)
	}
	out, err = exec.Command("go", "run", "./testdata/pattern").CombinedOutput()
	t.Logf("%.120s", out)
	if err == nil {
		t.Error("the program runs")
	}
}

var patterns = map[string]string{
	"a fixed word":      `Sherlock`,
	"one of five words": `Holmes|Watson|Lestrade|Moriarty|Adler`,
	"an e-mail address": `[a-z0-9._]+@[a-z0-9.]+\.[a-z]{2,}`,
	"a date":            `\d{4}-\d{2}-\d{2}`,
	"words in ing":      `\b[a-zA-Z]+ing\b`,
}

func text() string {
	const page = "The winter evening was falling, and Mr. Holmes was reading a letter from watson@baker.example. " +
		"It had been sent on 1889-06-19, in the morning. Nobody in the house had seen Sherlock leaving, " +
		"and the lady of the house was asking for him every hour, without getting an answer. "
	return strings.Repeat(page, 7000)
}

// How long it takes to find all of them in 2 MB, in Go and in Node.
func TestSpeed(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node isn't installed")
	}
	dir, long := t.TempDir(), text()
	b, _ := json.Marshal(patterns)
	if os.WriteFile(filepath.Join(dir, "text"), []byte(long), 0o600) != nil ||
		os.WriteFile(filepath.Join(dir, "patterns"), b, 0o600) != nil {
		t.Fatal("can't write the files")
	}
	out, err := exec.Command(node, "testdata/find.js", dir).Output()
	if err != nil {
		t.Fatal(err)
	}
	var theirs map[string]struct {
		Found        int
		Milliseconds float64
	}
	if err := json.Unmarshal(out, &theirs); err != nil {
		t.Fatal(err)
	}
	slower := 0
	for what, pattern := range patterns {
		re, best, found := regexp.MustCompile(pattern), time.Hour, 0
		for range 5 {
			start := time.Now()
			found = len(re.FindAllStringIndex(long, -1))
			best = min(best, time.Since(start))
		}
		ms := float64(best.Microseconds()) / 1000
		t.Logf("%-18s %6d found, Go %6.1f ms, Node %6.1f ms, %.1f times as long", what, found, ms, theirs[what].Milliseconds, ms/theirs[what].Milliseconds)
		if found != theirs[what].Found {
			t.Errorf("Node finds %d", theirs[what].Found)
		}
		if ms > 2*theirs[what].Milliseconds {
			slower++
		}
	}
	if slower < 2 {
		t.Errorf("only %d of the patterns take more than twice as long as in Node", slower)
	}
}

// What Go gets for it: no pattern can be made to take for ever.
func TestSafe(t *testing.T) {
	bad := strings.Repeat("a", 24) + "!"
	start := time.Now()
	regexp.MustCompile(`^(a+)+$`).MatchString(bad)
	ours := time.Since(start)
	t.Logf("(a+)+ on 24 letters: Go %v", ours)
	if ours > 50*time.Millisecond {
		t.Error("that's slow")
	}
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node isn't installed")
	}
	out, err := exec.Command(node, "-e", `const s = performance.now(); /^(a+)+$/.test("`+bad+`"); console.log(Math.round(performance.now() - s))`).Output()
	t.Logf("Node: %s ms, and twice that for every letter more %v", strings.TrimSpace(string(out)), errText(err))
}

func errText(err error) string {
	if err == nil {
		return ""
	}
	return "error: " + err.Error()
}
