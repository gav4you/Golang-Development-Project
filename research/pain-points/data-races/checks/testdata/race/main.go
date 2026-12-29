// Goroutines that share something without a lock.
package main

import (
	"fmt"
	"os"
	"sync"
)

const each = 100_000

func count(lock sync.Locker) int {
	n := 0
	var wg sync.WaitGroup
	for range 4 {
		wg.Go(func() {
			for range each {
				lock.Lock()
				n++
				lock.Unlock()
			}
		})
	}
	wg.Wait()
	return n
}

type nothing struct{}

func (nothing) Lock()   {}
func (nothing) Unlock() {}

func main() {
	switch {
	case len(os.Args) == 1:
		fmt.Printf("without a lock: %d of %d\n", count(nothing{}), 4*each)
		fmt.Printf("with a lock: %d of %d\n", count(&sync.Mutex{}), 4*each)
	case os.Args[1] == "map":
		visits := map[int]int{}
		done := make(chan bool)
		for range 4 {
			go func() {
				defer func() { fmt.Println("recovered:", recover()); done <- true }()
				for i := range 10_000_000 {
					visits[i%10]++
				}
			}()
		}
		<-done
	case os.Args[1] == "rare" && len(os.Args) == 3: // only with one more argument
		fmt.Println(count(nothing{}))
	}
}
