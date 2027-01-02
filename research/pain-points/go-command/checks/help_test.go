package checks

import (
	"os/exec"
	"regexp"
	"slices"
	"strings"
	"testing"
)

func help(topic ...string) string {
	out, _ := exec.Command("go", append([]string{"help"}, topic...)...).CombinedOutput()
	return string(out)
}

// The commands and topics that a page of help lists.
func listed(page string) (names []string) {
	for _, list := range regexp.MustCompile(`(?s)(?:The commands are|Additional help topics):\n(.*?)\nUse `).FindAllStringSubmatch(page, -1) {
		for _, line := range strings.Split(list[1], "\n") {
			if words := strings.Fields(line); len(words) > 1 {
				names = append(names, words[0])
			}
		}
	}
	return names
}

// How much there is to read.
func TestPages(t *testing.T) {
	pages, words := 1, len(strings.Fields(help()))
	read := func(topic ...string) {
		text := help(topic...)
		if strings.Contains(text, "unknown help topic") {
			t.Errorf("no help for %v", topic)
			return
		}
		pages++
		words += len(strings.Fields(text))
	}
	for _, name := range listed(help()) {
		read(name)
		for _, sub := range listed(help(name)) {
			read(name, sub)
		}
	}
	t.Logf("%d pages of help with %d words", pages, words)
}

// How many flags go test has, and on how many pages they are.
func TestFlags(t *testing.T) {
	flag := regexp.MustCompile(`(?m)^\t(-[A-Za-z]+)\b`)
	var all []string
	for _, page := range []string{"test", "testflag", "build"} {
		var here []string
		for _, m := range flag.FindAllStringSubmatch(help(page), -1) {
			if !slices.Contains(all, m[1]) {
				all = append(all, m[1])
				here = append(here, m[1])
			}
		}
		t.Logf("go help %-8s %2d flags: %s", page, len(here), strings.Join(here, " "))
	}
	t.Logf("go test has %d flags, on three pages", len(all))

	// Go 1.28 will print them.
	out, _ := exec.Command("go", "test", "-help").CombinedOutput()
	t.Logf("go test -help says\n%s", out)
	if strings.Contains(string(out), "-race") {
		t.Error("it shows the flags now")
	}
}
