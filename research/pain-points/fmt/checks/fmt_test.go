package checks

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"
)

type account struct {
	mu   sync.Mutex
	name string
}

func (a *account) String() string {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.name
}

// Printing a value can call code of its own. Here it waits for a lock that the
// caller already holds.
func TestPrintingWaitsForever(t *testing.T) {
	a := &account{name: "ana"}
	done := make(chan string)
	a.mu.Lock()
	go func() { done <- fmt.Sprintf("closing %v", a) }()
	select {
	case s := <-done:
		t.Errorf("it printed %q", s)
	case <-time.After(200 * time.Millisecond):
		t.Log("still waiting after 200 ms")
	}
	a.mu.Unlock()
	t.Log("without the lock:", <-done)
}

// What fmt adds to a program for Linux, and to one that uses net/http.
func TestSize(t *testing.T) {
	size := func(name string) float64 {
		file := filepath.Join(t.TempDir(), name)
		cmd := exec.Command("go", "build", "-trimpath", "-ldflags=-s -w", "-o", file, "./testdata/size/"+name)
		cmd.Env = append(os.Environ(), "GOOS=linux", "GOARCH=amd64", "CGO_ENABLED=0")
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("%v\n%s", err, out)
		}
		info, err := os.Stat(file)
		if err != nil {
			t.Fatal(err)
		}
		kib := float64(info.Size()) / 1024
		t.Logf("%-14s %6.0f KiB", name, kib)
		return kib
	}
	size("println")
	without, with := size("text"), size("fmt")
	if with < without+100 {
		t.Errorf("fmt adds only %.0f KiB now", with-without)
	}
	without, with = size("http"), size("http-and-fmt")
	if with > 1.01*without {
		t.Errorf("fmt adds %.0f%% to a web server", 100*(with/without-1))
	}
}

// Which packages of the standard library bring fmt with them.
func TestWhoNeedsFmt(t *testing.T) {
	out, err := exec.Command("go", "list", "-f", `{{.ImportPath}} {{join .Deps " "}}`, "std").Output()
	if err != nil {
		t.Fatal(err)
	}
	all, with := 0, 0
	var without []string
	for line := range strings.Lines(string(out)) {
		f := strings.Fields(line)
		if name := "/" + f[0] + "/"; strings.Contains(name, "/internal/") || strings.HasPrefix(name, "/vendor/") {
			continue
		}
		all++
		if strings.Contains(line, " fmt ") || strings.HasSuffix(strings.TrimSpace(line), " fmt") {
			with++
		} else {
			without = append(without, f[0])
		}
	}
	t.Logf("%d of %d packages need fmt. These don't: %s", with, all, strings.Join(without, " "))
	if with < 60 {
		t.Error("that's fewer than it was")
	}
}

var n, text, result = 12345, "items", ""

func BenchmarkSprintf(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		result = fmt.Sprintf("%d %s", n, text)
	}
}

func BenchmarkStrconv(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		result = strconv.Itoa(n) + " " + text
	}
}
