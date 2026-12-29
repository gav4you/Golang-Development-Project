// A pattern without its last bracket.
package main

import "regexp"

var date = regexp.MustCompile(`(\d{4})-(\d{2}`)

func main() { println(date.MatchString("2026-12-29")) }
