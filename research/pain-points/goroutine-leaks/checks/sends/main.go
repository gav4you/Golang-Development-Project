// Sends leaves a goroutine behind in 23 ways, each waiting for ever to send a
// value, and prints Go's list of leaks. The names say what Go 1.27 does: the
// list has those that begin with found, and misses those that begin with
// missed. There the value is kept in the same place as the channel, or in a
// place that leads to it.
package main

import (
	"os"
	"runtime/pprof"
	"time"
)

type part struct{ word string }

type thing struct {
	out   chan string
	word  string
	part  part
	other *part
	next  *thing
}

type group struct{}

func (group) Go(f func()) { go f() }

type problem string

func (problem) Error() string { return "" }

func missedVariable(v string) {
	c := make(chan string)
	go func() { c <- v }()
}

func missedPart(p part) {
	c := make(chan string)
	go func() { c <- p.word }()
}

func missedInGroup(v string) {
	c := make(chan string)
	group{}.Go(func() { c <- v })
}

func missedInLoop(v string) {
	c := make(chan string)
	for _, v := range []string{v} {
		go func() { c <- v }()
	}
}

func missedCounter() {
	c := make(chan int)
	for i := 0; i < 1; i++ {
		go func() { c <- i }()
	}
}

func missedChangedBefore(v string) {
	c := make(chan string)
	v = v[1:]
	go func() { c <- v }()
}

func missedThing(v string) {
	x := &thing{out: make(chan string)}
	go func() { x.out <- v }()
}

func (x *thing) missedField()       { x.out <- x.word }
func (x *thing) missedPartOfField() { x.out <- x.part.word }
func (x *thing) missedFurtherOn()   { x.next.out <- x.word }

func foundComputed(v string) {
	c := make(chan string)
	go func() { c <- v + "!" }()
}

func foundParameter(v string) {
	c := make(chan string)
	go func(v string) { c <- v }(v)
}

func foundCopy(v string) {
	c := make(chan string)
	go func() { v := v; c <- v }()
}

func foundChanged(v string) {
	c := make(chan string)
	use(func() { println(v) })
	v = "" // after a function took it over, so all of them get its address
	go func() { c <- v }()
}

func foundChangedInLoop(v string) {
	c := make(chan string)
	for range 1 {
		v = v[1:]
		go func() { c <- v }()
	}
}

func foundAddress(v string) {
	c := make(chan string)
	use(&v)
	go func() { c <- v }()
}

func foundInSelect(v string) {
	c, stop := make(chan string), make(chan bool)
	go func() {
		select {
		case c <- v:
		case <-stop:
		}
	}()
}

func foundInterface(v problem) {
	c := make(chan error)
	go func() { c <- v }()
}

func foundBig(v string) {
	c := make(chan [17]string)
	big := [17]string{v}
	go func() { c <- big }()
}

func foundOwnVariable(v string) {
	c := make(chan string)
	go func() {
		own := v[1:]
		use(func() { println(own) })
		c <- own
	}()
}

func foundOwnChannel(v string) {
	go func() {
		c := make(chan string)
		c <- v
	}()
}

func foundElsewhere(v string) {
	c := make(chan string)
	p := &part{v}
	go func() { c <- p.word }()
}

func (x *thing) foundOutside() { x.out <- x.other.word }

var kept = make(chan string)

// This one is still in reach, so it isn't a leak yet.
func waiting(v string) { go func() { kept <- v }() }

//go:noinline
func use(any) {}

func main() {
	v := os.Args[0]
	missedVariable(v)
	missedPart(part{v})
	missedInGroup(v)
	missedInLoop(v)
	missedCounter()
	missedChangedBefore(v)
	missedThing(v)
	go (&thing{out: make(chan string), word: v}).missedField()
	go (&thing{out: make(chan string), part: part{v}}).missedPartOfField()
	go (&thing{word: v, next: &thing{out: make(chan string)}}).missedFurtherOn()
	foundComputed(v)
	foundParameter(v)
	foundCopy(v)
	foundChanged(v)
	foundChangedInLoop(v)
	foundAddress(v)
	foundInSelect(v)
	foundInterface(problem(v))
	foundBig(v)
	foundOwnVariable(v)
	foundOwnChannel(v)
	foundElsewhere(v)
	go (&thing{out: make(chan string), other: &part{v}}).foundOutside()
	waiting(v)
	time.Sleep(100 * time.Millisecond)
	pprof.Lookup("goroutineleak").WriteTo(os.Stdout, 1)
	<-kept
}
