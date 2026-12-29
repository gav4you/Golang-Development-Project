// Everything here compiles and does something else than it looks like. The
// comment says whether go vet finds the mistake.
package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
)

type notFound struct{ name string }

func (e *notFound) Error() string { return e.name + " isn't there" }

// find gives a nil pointer when all is well, but its caller gets an error.
func find(name string) error {
	var problem *notFound
	if name == "" {
		problem = &notFound{name}
	}
	return problem
}

// counter adds up what a web server sends. It hides what the
// http.ResponseWriter in it can do besides, such as sending at once.
type counter struct {
	http.ResponseWriter
	bytes int
}

func (c *counter) Write(p []byte) (int, error) {
	c.bytes += len(p)
	return c.ResponseWriter.Write(p)
}

type price float64

func (p price) MarshalJson() ([]byte, error) { return []byte(`"a price"`), nil } // JSON, not Json

type temperature float64

func (t temperature) MarshalJSON() string { return "warm" } // vet

type shape interface{ area() float64 }

type (
	square   struct{ side float64 }
	circle   struct{ radius float64 }
	triangle struct{ base, height float64 } // new, and describe doesn't know it
)

func (s square) area() float64   { return s.side * s.side }
func (c circle) area() float64   { return 3.14 * c.radius * c.radius }
func (t triangle) area() float64 { return t.base * t.height / 2 }

func describe(s shape) string {
	switch s.(type) {
	case square:
		return "a square"
	case circle:
		return "a circle"
	}
	return ""
}

func same(a, b any) (answer string) {
	defer func() {
		if r := recover(); r != nil {
			answer = fmt.Sprint("panic: ", r)
		}
	}()
	return fmt.Sprint(a == b)
}

func main() {
	fmt.Println("find failed:", find("ana") != nil)

	var w http.ResponseWriter = httptest.NewRecorder()
	_, before := w.(http.Flusher)
	w = &counter{ResponseWriter: w}
	_, after := w.(http.Flusher)
	fmt.Println("can send at once:", before, "and in a wrapper:", after)

	b, _ := json.Marshal([]any{price(2.5), temperature(21)})
	fmt.Println("as JSON:", string(b))

	fmt.Printf("a triangle is %q\n", describe(triangle{1, 1}))

	fmt.Println("same number:", same(1, 1))
	fmt.Println("same list:", same([]int{1}, []int{1}))
}
