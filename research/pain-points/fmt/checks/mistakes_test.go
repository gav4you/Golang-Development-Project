package checks

import (
	"os"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"testing"
)

// Everything in testdata/mistakes compiles, and none of it does what it looks
// like. go vet finds the lines that end in "// vet", and no others. What the
// program prints is in prints.txt.
func TestMistakes(t *testing.T) {
	code, err := os.ReadFile("testdata/mistakes/main.go")
	if err != nil {
		t.Fatal(err)
	}
	out, _ := exec.Command("go", "vet", "./testdata/mistakes").CombinedOutput()
	found := map[int]bool{}
	for _, m := range regexp.MustCompile(`main\.go:(\d+):`).FindAllStringSubmatch(string(out), -1) {
		line, _ := strconv.Atoi(m[1])
		found[line] = true
	}
	for i, line := range strings.Split(string(code), "\n") {
		if marked := strings.HasSuffix(line, "// vet"); marked != found[i+1] {
			t.Errorf("line %d, found by go vet: %v\n%s", i+1, found[i+1], line)
		}
	}
	t.Logf("go vet finds %d", len(found))

	want, err := os.ReadFile("testdata/mistakes/prints.txt")
	if err != nil {
		t.Fatal(err)
	}
	out, _ = exec.Command("go", "run", "./testdata/mistakes").CombinedOutput()
	got := string(out)
	if strings.Contains(string(want), "<address>") { // of a number in memory, another one in each run
		got = regexp.MustCompile(`\d{9,}`).ReplaceAllString(got, "<address>")
	}
	t.Logf("the program prints\n%s", got)
	if got != string(want) {
		t.Errorf("not\n%s", want)
	}
}
