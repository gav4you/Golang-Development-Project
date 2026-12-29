// Times a call of a C function that does next to nothing, and of the same in Go.
package main

// static int add(int a, int b) { return a + b; }
import "C"

import (
	"fmt"
	"time"
)

//go:noinline
func add(a, b int) int { return a + b }

func main() {
	const n = 10_000_000
	sum := 0
	best := func(f func()) float64 {
		d := time.Hour
		for range 5 {
			start := time.Now()
			f()
			d = min(d, time.Since(start))
		}
		return float64(d.Nanoseconds()) / n
	}
	c := best(func() {
		for i := range n {
			sum += int(C.add(C.int(i&7), 1))
		}
	})
	g := best(func() {
		for i := range n {
			sum += add(i&7, 1)
		}
	})
	fmt.Printf("a call of C takes %.1f ns, of Go %.1f ns (%d)\n", c, g, sum&1)
}
