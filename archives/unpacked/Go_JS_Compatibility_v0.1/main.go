package main

import (
	"encoding/json"
	upstream "example.org/jbc/refgo"
	"os"
	"strings"
	"unicode"
	"unicode/utf8"
)

type Case struct{ Project, Platform, Text string }
type Observation struct{ Bytes, Runes, Baseline, Candidate int }

// JS trim strips the byte order mark but preserves NEXT LINE.
func trimJS(s string) string {
	return strings.TrimFunc(s, func(r rune) bool {
		return r == '\uFEFF' || (r != '\u0085' && unicode.IsSpace(r))
	})
}
func measure(c Case) Observation {
	s, p := c.Text, c.Platform
	o := Observation{Bytes: len(s), Runes: utf8.RuneCountInString(s)}
	switch c.Project {
	case "postiz":
		// X is only a reuse experiment, not a complete twitter-text port.
		switch p {
		case "x":
			o.Baseline = upstream.TextLength("x", s)
		case "threads":
			o.Baseline = o.Runes
		default:
			o.Baseline = upstream.UTF16Length(s)
		}
		o.Candidate = o.Baseline
	case "openpost":
		o.Baseline = upstream.TextLength(p, s)
		o.Candidate = o.Baseline
		switch p {
		case "youtube":
			o.Candidate = len(trimJS(s))
		case "tiktok":
			o.Candidate = upstream.UTF16Length(trimJS(s))
		}
	default:
		panic("bad project")
	}
	return o
}
func main() {
	var cases []Case
	if err := json.NewDecoder(os.Stdin).Decode(&cases); err != nil {
		panic(err)
	}
	results := make([]Observation, len(cases))
	for i, c := range cases {
		results[i] = measure(c)
	}
	if err := json.NewEncoder(os.Stdout).Encode(results); err != nil {
		panic(err)
	}
}
