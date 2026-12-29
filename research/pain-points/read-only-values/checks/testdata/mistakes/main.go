// All of this is meant to stay as it is, and any package can change it.
package main

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

var weekdays = []string{"Monday", "Tuesday"} // const isn't allowed here

func Weekdays() []string { return weekdays }

type settings struct{ limits map[string]int }

func (s settings) Limits() map[string]int { return s.limits } // s is a copy, limits isn't

func main() {
	Weekdays()[0] = "Sunday"
	fmt.Println("the first weekday:", weekdays[0])

	s := settings{map[string]int{"uploads": 5}}
	s.Limits()["uploads"] = 500
	fmt.Println("the limit:", s.limits["uploads"])

	http.DefaultClient.Timeout = time.Nanosecond
	_, err := http.Get("http://localhost")
	fmt.Println("every web request of the program:", strings.Contains(err.Error(), "Timeout") || strings.Contains(err.Error(), "deadline"))

	io.EOF = nil // any package can do this to all others
	_, err = io.ReadAll(&patient{r: strings.NewReader("Hello")})
	fmt.Println("reading a text of five letters:", err)
}

// patient reads from r, but not for ever.
type patient struct {
	r     io.Reader
	reads int
}

func (p *patient) Read(b []byte) (int, error) {
	if p.reads++; p.reads > 1000 {
		return 0, errors.New("still no end after 1000 reads")
	}
	return p.r.Read(b)
}
