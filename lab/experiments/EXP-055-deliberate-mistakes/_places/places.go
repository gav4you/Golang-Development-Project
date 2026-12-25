// Package places uses what no test of the Go Web Platform uses yet. It runs with Go and as page code,
// and both have to say the same.
package places

import (
	"encoding/json"
	"strconv"
	"strings"

	"PLATFORM/web"
)

type State struct{ Out string }

func open(s *State, b *web.Browser, start web.Start) {}

func all(s *State, b *web.Browser, e web.Event) { s.Out = All() }

// Go doesn't say what a float below the smallest int becomes, so the page has to stop.
func belowZero(s *State, b *web.Browser, e web.Event) {
	x := -9.3e18
	s.Out += strconv.Itoa(int(x))
}

var Page = web.Page[State]{Open: open, Actions: []web.Action[State]{
	{Name: "all", Do: all},
	{Name: "a float far below zero", Do: belowZero},
}}

type place struct {
	name string
	use  func() []string
}

// All says what every place gives.
func All() string {
	out := ""
	for _, p := range places {
		out += p.name + ": " + strings.Join(p.use(), " ") + "\n"
	}
	return out
}

var places = []place{
	{"two to three times as many elements at once", func() []string {
		var out []string
		for _, n := range []int{1, 3, 7, 10, 100, 200, 300, 1000} {
			for _, more := range []int{1, n - 1, n, n + 1, n + n/2, 2*n - 1, 2 * n, 2*n + 1} {
				out = append(out, strconv.Itoa(room(append(make([]int, n), make([]int, more)...))))
				out = append(out, strconv.Itoa(roomOfBytes(append(make([]byte, n), make([]byte, more)...))))
			}
		}
		return out
	}},
	{"a list grows from more than 255 elements", func() []string {
		var out []string
		for _, n := range []int{255, 256, 257, 511, 512, 513, 768, 871, 1000, 1024} {
			out = append(out, rooms(append(make([]int, n), 1), append(make([]byte, n), 1), append(make([]string, n), ""), append(make([]*node, n), nil)))
		}
		// After one step there is room for 567 elements, and that is enough.
		return append(out, strconv.Itoa(room(append(make([]int, 300), make([]int, 267)...))))
	}},
	{"up to 1,200 bytes", func() []string {
		var out []string
		for n := 1; n < 150; n++ {
			out = append(out, rooms(append([]int(nil), make([]int, n)...), append([]byte(nil), make([]byte, 8*n)...), append([]string(nil), make([]string, n)...), append([]*node(nil), make([]*node, n)...)))
		}
		return out
	}},
	{"around 32 KB", func() []string {
		var out []string
		for _, n := range []int{2047, 2048, 2049, 4000, 4094, 4095, 4096, 4097, 5000, 5120, 5121, 6000, 8191, 8192, 8193, 20000} {
			out = append(out, rooms(append([]int(nil), make([]int, n)...), append([]byte(nil), make([]byte, 8*n)...), append([]string(nil), make([]string, n)...), append([]*node(nil), make([]*node, n)...)))
			out = append(out, rooms(append(make([]int, n), 1), append(make([]byte, 8*n), 1), append(make([]string, n), ""), append(make([]*node, n), nil)))
		}
		return out
	}},
	{"a full list that was cut from another one", func() []string {
		var out []string
		s := []int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
		for i := range s {
			t := append(s[i:], 99)
			out = append(out, strconv.Itoa(t[0]), strconv.Itoa(len(t)), strconv.Itoa(room(t)))
		}
		return out
	}},
	{"what json.Marshal gives", func() []string {
		var out []string
		for _, text := range []string{"", "seven b", "a text that is longer than thirty-two bytes"} {
			b, _ := json.Marshal(texts{text})
			out = append(out, string(b), strconv.Itoa(roomOfBytes(b)))
		}
		return out
	}},
	{"JSON into an empty list", func() []string {
		var out []string
		for _, text := range []string{"[1]", "[1,2]", "[1,2,3]", "[1,2,3,4,5,6,7,8,9]"} {
			var to numbers
			json.Unmarshal([]byte(`{"L":`+text+`}`), &to)
			out = append(out, strconv.Itoa(len(to.L)), strconv.Itoa(room(to.L)))
		}
		return out
	}},
	{"JSON into a list that was cut from another one", func() []string {
		s := []int{1, 2, 3, 4, 5}
		to := numbers{s[1:3]}
		json.Unmarshal([]byte(`{"L":[10,20,30,40,50,60,70]}`), &to)
		out := []string{strconv.Itoa(room(to.L))}
		for _, x := range append(to.L, s...) {
			out = append(out, strconv.Itoa(x))
		}
		return out
	}},
	{"a text with a multiple of 64 bytes", func() []string {
		var out []string
		for _, n := range []int{31, 32, 33, 63, 64, 65, 96, 128} {
			s, t := strings.Repeat("é", n), strings.Repeat("a", n)+"é"
			out = append(out, strconv.Itoa(len(s[10:])), s[len(s)-4:], s[:4], t[10:], t[len(t)-2:])
		}
		return out
	}},
	{"the first and the last letters of each length", func() []string {
		var out []string
		for i, r := range "a\u007fb\u0080c\u07ffd\u0800e\uffffg\U00010000h\U0010ffffi" {
			out = append(out, strconv.Itoa(i), strconv.Itoa(int(r)))
		}
		return out
	}},
	{"a float becomes a whole number without a sign", func() []string {
		var out []string
		for _, x := range []float64{0, 0.25, 0.5, 0.99, 1, 1.5, 4294967295.5, 1e15} {
			out = append(out, strconv.Itoa(int(uint(x))))
		}
		return out
	}},
	{"a float becomes a whole number with a sign", func() []string {
		var out []string
		for _, x := range []float64{-0.5, -1.5, 0.5, 1.5, -1e15, 1e15, -9223372036854775808} {
			out = append(out, strconv.Itoa(int(x)))
		}
		return out
	}},
}

type (
	texts   struct{ T string }
	numbers struct{ L []int }
	node    struct{ next *node }
)

func rooms(a []int, b []byte, c []string, d []*node) string {
	return strconv.Itoa(room(a)) + "/" + strconv.Itoa(roomOfBytes(b)) + "/" + strconv.Itoa(roomOfTexts(c)) + "/" + strconv.Itoa(roomOfNodes(d))
}

// room is how many elements append can add to s before it makes a copy. As long as there is room, two
// lists that come from the same one share the next element, and the second append changes both.
func room(s []int) int {
	for n := 0; ; n++ {
		a, b := append(s, 1), append(s, 2)
		if a[len(s)] == 1 {
			return n
		}
		s = b
	}
}

func roomOfBytes(s []byte) int {
	for n := 0; ; n++ {
		a, b := append(s, 1), append(s, 2)
		if a[len(s)] == 1 {
			return n
		}
		s = b
	}
}

func roomOfTexts(s []string) int {
	for n := 0; ; n++ {
		a, b := append(s, "1"), append(s, "2")
		if a[len(s)] == "1" {
			return n
		}
		s = b
	}
}

func roomOfNodes(s []*node) int {
	one, two := &node{}, &node{}
	for n := 0; ; n++ {
		a, b := append(s, one), append(s, two)
		if a[len(s)] == one {
			return n
		}
		s = b
	}
}
