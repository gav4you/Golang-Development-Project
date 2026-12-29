package checks

import (
	"container/heap"
	"fmt"
	"os/exec"
	"slices"
	"testing"
)

// Go's own heap: five methods for each kind of value, and it takes anything.
type queue []int

func (q queue) Len() int           { return len(q) }
func (q queue) Less(i, j int) bool { return q[i] < q[j] }
func (q queue) Swap(i, j int)      { q[i], q[j] = q[j], q[i] }
func (q *queue) Push(v any)        { *q = append(*q, v.(int)) }
func (q *queue) Pop() any {
	old := *q
	last := old[len(old)-1]
	*q = old[:len(old)-1]
	return last
}

func TestHeap(t *testing.T) {
	q := &queue{}
	heap.Push(q, 3)
	heap.Push(q, 1)
	if got := heap.Pop(q); got != 1 {
		t.Fatal(got)
	}
	defer func() {
		r := recover()
		t.Log("a text in a queue of numbers:", r)
		if r == nil {
			t.Error("it takes it now")
		}
		if out, err := exec.Command("go", "vet", ".").CombinedOutput(); err != nil {
			t.Errorf("go vet finds it now: %s", out)
		}
	}()
	heap.Push(q, "three")
}

// A map forgets in which order its keys came, and has another one each time.
func TestOrder(t *testing.T) {
	orders := map[string]bool{}
	for range 50 {
		m := map[string]int{"first": 1, "second": 2, "third": 3, "fourth": 4}
		s := ""
		for k := range m {
			s += k + " "
		}
		orders[s] = true
	}
	t.Logf("%d orders in 50 rounds", len(orders))
	if len(orders) < 2 {
		t.Error("the order stays the same now")
	}
}

// A set is a map with nothing in it. What two sets have in common takes a loop.
func TestSet(t *testing.T) {
	team, admins := map[string]struct{}{"ana": {}, "bob": {}}, map[string]struct{}{"ana": {}, "eve": {}}
	var both []string
	for name := range team {
		if _, ok := admins[name]; ok {
			both = append(both, name)
		}
	}
	slices.Sort(both)
	t.Log(both, "from", fmt.Sprint(team))
	if len(both) != 1 {
		t.Error(both)
	}
}
