// Everything here is nil without having been set to it, and Go lets it run.
package main

import (
	"encoding/json"
	"fmt"
)

type user struct {
	Name    string
	Boss    *user
	Tags    []string
	Scores  map[string]int
	OnLogin func()
}

func find(name string) *user { return nil } // nothing says that it can be nil

func try(what string, f func()) {
	defer func() {
		if r := recover(); r != nil {
			fmt.Printf("%s: panic: %v\n", what, r)
		}
	}()
	f()
	fmt.Printf("%s: fine\n", what)
}

func main() {
	u := user{Name: "ana"}
	try("the name of somebody who wasn't found", func() { fmt.Println(find("bob").Name) })
	try("the boss of somebody without one", func() { fmt.Println(u.Boss.Name) })
	try("reading a score", func() { _ = u.Scores["go"] })
	try("writing a score", func() { u.Scores["go"] = 1 })
	try("adding a tag", func() { u.Tags = append(u.Tags, "new") })
	try("calling a function that nobody gave", func() { u.OnLogin() })

	b, _ := json.Marshal(map[string][]string{"none": nil, "empty": {}})
	fmt.Println("two empty lists as JSON:", string(b))
}
