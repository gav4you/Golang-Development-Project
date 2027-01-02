package checks

import (
	"runtime"
	"runtime/debug"
	"runtime/metrics"
	"slices"
	"strconv"
	"sync"
	"testing"
	"time"
)

// What a server keeps in memory between two requests: small things that point
// to each other, or the same data without a pointer.
type thing struct {
	next *thing
	name *[3]int64
	id   int64
}

type flat struct{ next, name, id, a, b, c int64 }

const things = 5_000_000

var (
	linked []*thing
	flats  []flat
)

func keepLinked() {
	linked = make([]*thing, things)
	for i := range linked {
		linked[i] = &thing{name: &[3]int64{int64(i)}, id: int64(i)}
		if i > 0 {
			linked[i].next = linked[i-1]
		}
	}
}

func keepFlat() { flats = make([]flat, things) }

// answer does what a small request does: some garbage, and some work with it.
func answer(n int) int {
	m := map[string][]byte{}
	for i := range 200 {
		m[strconv.Itoa(n+i)] = make([]byte, 100)
	}
	sum := 0
	for k, v := range m {
		sum += len(k) + len(v)
	}
	return sum
}

type state struct {
	collector, processor float64 // seconds
	pauses               []uint64
	limits               []float64 // of the pauses
}

func look() state {
	runtime.GC() // these numbers are only brought up to date at its end
	s := []metrics.Sample{{Name: "/cpu/classes/gc/total:cpu-seconds"}, {Name: "/cpu/classes/total:cpu-seconds"}, {Name: "/cpu/classes/idle:cpu-seconds"}, {Name: "/sched/pauses/total/gc:seconds"}}
	metrics.Read(s)
	h := s[3].Value.Float64Histogram()
	return state{s[0].Value.Float64(), s[1].Value.Float64() - s[2].Value.Float64(), slices.Clone(h.Counts), h.Buckets}
}

// taken is the memory that the computer has given to the program for its things.
func taken() uint64 {
	s := []metrics.Sample{{Name: "/memory/classes/heap/objects:bytes"}, {Name: "/memory/classes/heap/unused:bytes"}, {Name: "/memory/classes/heap/free:bytes"}}
	metrics.Read(s)
	return s[0].Value.Uint64() + s[1].Value.Uint64() + s[2].Value.Uint64()
}

// Requests for a second, while the memory holds nothing, small things with
// pointers, or the same data without. Once without a break, and once with one
// after each request, so that the processors have time to spare. One processor
// is left to the computer, because its other work would look like a pause.
func TestRequests(t *testing.T) {
	defer runtime.GOMAXPROCS(runtime.GOMAXPROCS(max(1, runtime.NumCPU()-1)))
	share := map[string]float64{}
	for _, c := range []struct {
		what string
		keep func()
	}{{"nothing", func() {}}, {"things without pointers", keepFlat}, {"things with pointers", keepLinked}} {
		linked, flats = nil, nil
		c.keep()
		for _, busy := range []bool{true, false} {
			debug.FreeOSMemory()
			before, needs, most := look(), taken(), uint64(0)
			var mu sync.Mutex
			var wait sync.WaitGroup
			var took []time.Duration
			end := time.Now().Add(time.Second)
			for range runtime.GOMAXPROCS(0) {
				wait.Go(func() {
					var mine []time.Duration
					for n := 0; time.Now().Before(end); n++ {
						start := time.Now()
						if answer(n) == 0 {
							panic("no answer")
						}
						mine = append(mine, time.Since(start))
						if !busy {
							time.Sleep(100 * time.Microsecond)
						}
					}
					mu.Lock()
					defer mu.Unlock()
					took = append(took, mine...)
				})
			}
			wait.Go(func() {
				for time.Now().Before(end) {
					most = max(most, taken())
					time.Sleep(5 * time.Millisecond)
				}
			})
			wait.Wait()
			after := look()

			// The pauses between the two looks: the middle one and the longest.
			var pauses, half uint64
			for i := range after.pauses {
				after.pauses[i] -= before.pauses[i]
				pauses += after.pauses[i]
			}
			middle, longest := 0.0, 0.0
			for i, n := range after.pauses {
				if half += n; n > 0 {
					longest = after.limits[i+1]
					if middle == 0 && 2*half >= pauses {
						middle = longest
					}
				}
			}

			slices.Sort(took)
			usual, slow := took[len(took)/2], took[len(took)*999/1000]
			part := (after.collector - before.collector) / (after.processor - before.processor)
			load := "no break"
			if !busy {
				load = "breaks  "
			}
			t.Logf("%-23s %s | collector %2.0f%% of the work | pauses %.2f ms, longest %.2f | requests %3d µs, slowest of 1,000 %5d µs, %3.0f times | memory %3d MB, up to %3d",
				c.what, load, 100*part, middle*1000, longest*1000, usual.Microseconds(), slow.Microseconds(), float64(slow)/float64(usual), needs/1e6, most/1e6)
			if busy {
				share[c.what] = part
			}
		}
	}
	if share["things with pointers"] < 2*share["things without pointers"] {
		t.Error("pointers don't cost much any more")
	}
}
