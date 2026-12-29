// Twelve mistakes from https://100go.co, the number in front of each is its
// number there.
package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"sync"
	"time"
)

type counter struct {
	mu sync.Mutex
	n  int
}

func (c counter) add() { // vet
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n++
}

type account struct{ balance int }

func main() {
	// 1: a variable that hides another one
	limit := 10
	if big := true; big {
		limit := 1000
		limit++
	}
	fmt.Println("1 limit:", limit)

	// 18: a number that doesn't fit
	var small int8 = 127
	small++
	fmt.Println("18 one more than 127:", small)

	// 24: a copy into a list without room
	var backup []int
	copy(backup, []int{1, 2, 3})
	fmt.Println("24 copied:", len(backup))

	// 25: an append that changes another list
	list := []int{1, 2, 3}
	first := append(list[:1], 9)
	fmt.Println("25 the whole list:", list, "after a change to", first)

	// 30: a loop that changes copies
	accounts := []account{{100}, {200}}
	for _, a := range accounts {
		a.balance += 50
	}
	fmt.Println("30 balances:", accounts)

	// 34: a break that leaves the switch and not the loop
	rounds := 0
	for i := range 5 {
		switch i {
		case 2:
			break
		}
		rounds++
	}
	fmt.Println("34 rounds:", rounds)

	// 35: defer in a loop runs at the end of the function
	open := 0
	func() {
		for range 3 {
			open++
			defer func() { open-- }()
		}
		fmt.Println("35 still open after the loop:", open)
	}()

	// 47: what defer gets is worked out at once
	func() {
		status := "started"
		defer fmt.Println("47 status:", status)
		status = "done"
	}()

	// 71: a goroutine that is counted too late
	var wg sync.WaitGroup
	done := make(chan bool)
	go func() {
		wg.Add(1) // vet
		defer wg.Done()
		done <- true
	}()
	wg.Wait()
	fmt.Println("71 waited for nobody")
	<-done

	// 74: a lock that is copied
	var c counter
	c.add()
	fmt.Println("74 counted:", c.n)

	// 75: ten of what?
	start := time.Now()
	time.Sleep(10)
	fmt.Println("75 slept for less than 5 ms:", time.Since(start) < 5*time.Millisecond)

	// 80: an answer goes on after the error
	w := httptest.NewRecorder()
	func(w http.ResponseWriter) {
		if limit < 100 {
			http.Error(w, "not allowed", http.StatusForbidden)
		}
		fmt.Fprint(w, "the secret")
	}(w)
	fmt.Printf("80 status %d, and still %q\n", w.Code, w.Body)
}
