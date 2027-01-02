package checks

import (
	"bytes"
	"context"
	"os/exec"
	"regexp"
	"runtime"
	"runtime/pprof"
	"strings"
	"testing"
	"time"
)

func ask(server string) string { return "the answer of " + server }

// fastest asks all servers and returns the first answer. The others wait for
// ever, because nobody takes theirs.
func fastest(servers []string) string {
	answers := make(chan string)
	for _, s := range servers {
		go func() { answers <- ask(s) }()
	}
	return <-answers
}

// first does the same with values that are there already.
func first(values []string) string {
	answers := make(chan string)
	for _, v := range values {
		go func() { answers <- v }()
	}
	return <-answers
}

var kept = make(chan int) // still in reach, so nobody can say that no answer will ever come

// A test that calls a function which leaks passes, and go vet says nothing.
func TestLeak(t *testing.T) {
	before := runtime.NumGoroutine()
	for range 1000 {
		fastest([]string{"a", "b", "c"})
	}
	time.Sleep(50 * time.Millisecond)
	left := runtime.NumGoroutine() - before
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	t.Logf("1,000 calls leave %d goroutines behind, with %d KiB of stacks", left, m.StackInuse/1024)
	if left < 1900 {
		t.Errorf("only %d", left)
	}
	if out, err := exec.Command("go", "vet", ".").CombinedOutput(); err != nil {
		t.Errorf("go vet finds it now: %s", out)
	}
}

// Go 1.27 can find goroutines that wait for something out of everybody's reach.
// It misses those that wait for something in reach, and also those that send a
// variable of the function around them: while they wait, the address of that
// variable leads to the channel. With go test -race it misses none of these.
func TestProfile(t *testing.T) {
	go func() { kept <- 1 }()
	ctx, cancel := context.WithCancel(context.Background())
	go func() { <-ctx.Done() }() // the control: this one will end
	fastest([]string{"a", "b"})
	first([]string{"a", "b"})
	time.Sleep(20 * time.Millisecond)

	p := pprof.Lookup("goroutineleak")
	if p == nil {
		t.Fatal("this version of Go has no such profile")
	}
	var b bytes.Buffer
	if err := p.WriteTo(&b, 1); err != nil {
		t.Fatal(err)
	}
	total, _, _ := strings.Cut(b.String(), "\n")
	t.Log(total)
	for name, want := range map[string]bool{"fastest": true, "first": false, "TestProfile": false} {
		found := strings.Contains(b.String(), "checks."+name+".func")
		t.Logf("%-12s found: %v", name, found)
		if found != want {
			t.Errorf("%s: it was %v on 29 December 2026\n%.3000s", name, want, b.String())
		}
	}
	cancel()
	<-kept
}

// list runs one of the programs in this folder, with or without the race
// detector, and returns what it prints.
func list(t *testing.T, program string, detector bool) string {
	args := []string{"run", program}
	if detector {
		args = []string{"run", "-race", program}
	}
	out, err := exec.Command("go", args...).CombinedOutput()
	if err != nil && detector {
		t.Skipf("the race detector doesn't work here: %s", out)
	}
	if err != nil {
		t.Fatalf("%v: %s", err, out)
	}
	return string(out)
}

// Of 23 ways to wait for ever until somebody receives, the list misses 10. The
// race detector makes Go copy each value first, and then it misses none.
func TestSends(t *testing.T) {
	name := regexp.MustCompile(`main\.(?:\(\*thing\)\.)?(missed|found|waiting)(\w*)(?:\.func\d)?\+`)
	for _, detector := range []bool{false, true} {
		n, want := map[string]int{}, 0
		if detector {
			want = 10
		}
		for _, m := range name.FindAllStringSubmatch(list(t, "./sends", detector), -1) {
			n[m[1]]++
		}
		t.Logf("race detector %-5v  %d of 13 are found, and %d of the 10 that are missed", detector, n["found"], n["missed"])
		if n["found"] != 13 || n["missed"] != want || n["waiting"] != 0 {
			t.Errorf("race detector %v: it was 13, %d and 0 on 30 December 2026: %v", detector, want, n)
		}
	}
}

// A goroutine that is missed also hides those that wait for it.
func TestWatcher(t *testing.T) {
	for _, detector := range []bool{false, true} {
		out, want := list(t, "./watcher", detector), "total 0\n"
		if detector {
			want = "total 300\n"
		}
		left, profile, _ := strings.Cut(out, "\n")
		total, _, _ := strings.Cut(profile, "\n")
		t.Logf("race detector %-5v  %s, %s", detector, left, total)
		if !strings.HasPrefix(out, "300 ") || !strings.Contains(out, want) {
			t.Errorf("race detector %v: it was 300 and %q on 30 December 2026: %.1000s", detector, want, out)
		}
	}
}
