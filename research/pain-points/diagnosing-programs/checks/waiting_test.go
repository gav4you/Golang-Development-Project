package checks

import (
	"bytes"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"runtime/pprof"
	"runtime/trace"
	"strings"
	"sync"
	"testing"
	"time"
)

var lock sync.Mutex

// A request of about 100 ms: it waits 95 for a lock, and calculates 5.
//
//go:noinline
func request() {
	waitForTheOther()
	calculate()
}

//go:noinline
func waitForTheOther() {
	lock.Lock()
	defer lock.Unlock()
}

//go:noinline
func calculate() {
	for start := time.Now(); time.Since(start) < 5*time.Millisecond; {
	}
}

func requests(n int) {
	for range n {
		lock.Lock()
		time.AfterFunc(95*time.Millisecond, lock.Unlock)
		request()
	}
}

// What each of Go's tools says about it.
func TestWaiting(t *testing.T) {
	dir := t.TempDir()
	show := func(what string, args ...string) string {
		out, err := exec.Command("go", append([]string{"tool"}, args...)...).Output()
		if err != nil {
			t.Fatalf("%s: %v", what, err)
		}
		t.Logf("%-45s names the waiting: %-5v names the calculating: %v", what,
			strings.Contains(string(out), "waitForTheOther"), strings.Contains(string(out), "calculate"))
		return string(out)
	}

	var cpu bytes.Buffer
	if err := pprof.StartCPUProfile(&cpu); err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	requests(20)
	took := time.Since(start)
	pprof.StopCPUProfile()
	t.Logf("20 requests took %.1f s", took.Seconds())
	t.Logf("without a setting, the profile for waiting has %d entries, the one for locks %d",
		pprof.Lookup("block").Count(), pprof.Lookup("mutex").Count())

	profile := filepath.Join(dir, "cpu")
	if err := os.WriteFile(profile, cpu.Bytes(), 0o644); err != nil {
		t.Fatal(err)
	}
	if out := show("the CPU profile", "pprof", "-top", profile); strings.Contains(out, "waitForTheOther") {
		t.Error("it sees the waiting now")
	}

	runtime.SetBlockProfileRate(1)
	requests(2)
	runtime.SetBlockProfileRate(0)
	var block bytes.Buffer
	if err := pprof.Lookup("block").WriteTo(&block, 0); err != nil {
		t.Fatal(err)
	}
	profile = filepath.Join(dir, "block")
	if err := os.WriteFile(profile, block.Bytes(), 0o644); err != nil {
		t.Fatal(err)
	}
	if out := show("the profile for waiting, when it's switched on", "pprof", "-top", profile); !strings.Contains(out, "waitForTheOther") {
		t.Error("it misses the waiting")
	}

	recorder := trace.NewFlightRecorder(trace.FlightRecorderConfig{MinAge: time.Second})
	if err := recorder.Start(); err != nil {
		t.Fatal(err)
	}
	requests(2)
	var recorded bytes.Buffer
	if _, err := recorder.WriteTo(&recorded); err != nil {
		t.Fatal(err)
	}
	recorder.Stop()
	file, sync := filepath.Join(dir, "trace"), filepath.Join(dir, "sync")
	if err := os.WriteFile(file, recorded.Bytes(), 0o644); err != nil {
		t.Fatal(err)
	}
	out, err := exec.Command("go", "tool", "trace", "-pprof=sync", file).Output()
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(sync, out, 0o644); err != nil {
		t.Fatal(err)
	}
	if out := show("the flight recorder, read without a browser", "pprof", "-top", sync); !strings.Contains(out, "waitForTheOther") {
		t.Error("it misses the waiting")
	}
}
