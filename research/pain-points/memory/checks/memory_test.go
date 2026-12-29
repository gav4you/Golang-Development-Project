package checks

import (
	"math"
	"runtime"
	"runtime/debug"
	"testing"
	"unsafe"
)

func megabytes() float64 {
	runtime.GC()
	runtime.GC()
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	return float64(m.HeapAlloc) / 1e6
}

// A map that was large once stays large.
func TestMapStaysLarge(t *testing.T) {
	start := megabytes()
	m := map[int][32]byte{}
	for i := range 1_000_000 {
		m[i] = [32]byte{}
	}
	full := megabytes() - start
	for i := range 1_000_000 {
		delete(m, i)
	}
	empty := megabytes() - start
	clear(m)
	cleared := megabytes() - start
	m[1] = [32]byte{}
	t.Logf("with a million entries %.0f MB, after deleting all of them %.0f MB, after clear %.0f MB, %d left", full, empty, cleared, len(m))
	m = map[int][32]byte{1: m[1]} // the control: a new map
	small := megabytes() - start
	t.Logf("in a new map %.0f MB", small)
	if empty < 0.8*full || small > 0.1*full {
		t.Error("it's different now")
	}
	runtime.KeepAlive(m)
}

// One byte keeps the megabyte that it's a part of.
func TestPartKeepsAll(t *testing.T) {
	start := megabytes()
	var parts, copies [][]byte
	for range 100 {
		file := make([]byte, 1_000_000)
		parts = append(parts, file[:1])
	}
	kept := megabytes() - start
	for _, p := range parts {
		copies = append(copies, append([]byte(nil), p...))
	}
	parts = nil
	freed := megabytes() - start
	t.Logf("100 parts of one byte keep %.0f MB, 100 copies %.0f MB", kept, freed)
	if kept < 90 || freed > 10 {
		t.Error("it's different now")
	}
	runtime.KeepAlive(copies)
	runtime.KeepAlive(parts)
}

// The order of the fields decides how much room a struct takes.
func TestOrderOfFields(t *testing.T) {
	type one struct {
		open  bool
		size  int64
		ready bool
	}
	type other struct {
		size  int64
		open  bool
		ready bool
	}
	t.Logf("the same three fields: %d bytes, and in another order %d", unsafe.Sizeof(one{}), unsafe.Sizeof(other{}))
	if unsafe.Sizeof(one{}) == unsafe.Sizeof(other{}) {
		t.Error("the compiler puts them in order now")
	}
}

// Go has no limit for its memory unless somebody sets one, whatever the
// container allows.
func TestLimit(t *testing.T) {
	limit := debug.SetMemoryLimit(-1)
	t.Logf("the limit is %d bytes", limit)
	if limit != math.MaxInt64 {
		t.Error("Go sets a limit now, or GOMEMLIMIT is set")
	}
}
