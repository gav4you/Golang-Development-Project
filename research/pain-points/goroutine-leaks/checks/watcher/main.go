// Watcher is a model of a function that one of the popular projects has. It
// hands on each change of something, with a goroutine for each of them, so that
// whoever makes a change never has to wait. If somebody stops watching while
// changes are still on their way, these goroutines wait for ever, and so does
// the one that waits for all of them.
package main

import (
	"fmt"
	"os"
	"runtime"
	"runtime/pprof"
	"sync"
	"time"
)

type source struct {
	mu      sync.Mutex
	changed *sync.Cond
	value   int
	taken   int // how many changes the watcher has seen
}

func (s *source) watch(stop chan bool) <-chan int {
	senders, out := make(chan int), make(chan int)
	go func() {
		var all sync.WaitGroup
		defer func() { all.Wait(); close(senders) }()
		s.mu.Lock()
		defer s.mu.Unlock()
		for !stopped(stop) {
			v := s.value
			all.Add(1)
			go func() {
				senders <- v
				all.Done()
			}()
			s.taken++
			s.changed.Wait()
		}
	}()
	go func() {
		defer close(out)
		for v := range senders {
			if stopped(stop) {
				return // here is the mistake: others may still want to send
			}
			out <- v
		}
	}()
	return out
}

func stopped(stop chan bool) bool {
	select {
	case <-stop:
		return true
	default:
		return false
	}
}

// change sets the value and waits until the watcher has seen it.
func (s *source) change(v int) {
	s.mu.Lock()
	s.value = v
	s.mu.Unlock()
	s.changed.Broadcast()
	for seen := 0; seen <= v; time.Sleep(10 * time.Microsecond) {
		s.mu.Lock()
		seen = s.taken
		s.mu.Unlock()
	}
}

func main() {
	before := runtime.NumGoroutine()
	for range 100 {
		s, stop := &source{}, make(chan bool)
		s.changed = sync.NewCond(&s.mu)
		values := s.watch(stop)
		<-values
		for i := range 4 {
			s.change(i + 1)
		}
		close(stop)
		s.changed.Broadcast()
		for range values {
		}
	}
	time.Sleep(100 * time.Millisecond)
	fmt.Println(runtime.NumGoroutine()-before, "goroutines are left")
	pprof.Lookup("goroutineleak").WriteTo(os.Stdout, 1)
}
