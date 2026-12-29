// Server does a few things that many servers do, and says how each one went.
//
//	server ADDRESS
package main

import (
	"cmp"
	"fmt"
	"mime"
	"net/http"
	"os"
	"os/user"
	"time"
)

func main() {
	for _, work := range []struct {
		what string
		do   func() (string, error)
	}{
		{"a page over HTTPS", func() (string, error) {
			resp, err := http.Get(os.Args[1])
			if err != nil {
				return "", err
			}
			defer resp.Body.Close()
			return resp.Status, nil
		}},
		{"the time in Berlin", func() (string, error) {
			zone, err := time.LoadLocation("Europe/Berlin")
			if err != nil {
				return "", err
			}
			return time.Date(2026, 7, 1, 10, 0, 0, 0, time.UTC).In(zone).Format("15:04"), nil
		}},
		{"a temporary file", func() (string, error) {
			f, err := os.CreateTemp("", "upload")
			if err != nil {
				return "", err
			}
			defer os.Remove(f.Name())
			return "made", f.Close()
		}},
		{"who runs it", func() (string, error) {
			u, err := user.Current()
			if err != nil {
				return "", err
			}
			return cmp.Or(u.Username, "nobody"), nil
		}},
		{"the type of a .csv file", kind(".csv")},
		{"the type of an .epub file", kind(".epub")},
	} {
		answer, err := work.do()
		if err != nil {
			answer = "error: " + err.Error()
		}
		fmt.Printf("%s: %s\n", work.what, answer)
	}
}

func kind(name string) func() (string, error) {
	return func() (string, error) { return cmp.Or(mime.TypeByExtension(name), "unknown"), nil }
}
