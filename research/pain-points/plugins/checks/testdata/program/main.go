// Loads a plugin and calls its function.
package main

import (
	"fmt"
	"os"
	"plugin"
)

func main() {
	p, err := plugin.Open(os.Args[1])
	if err != nil {
		fmt.Println(err)
		os.Exit(1)
	}
	f, err := p.Lookup("Greet")
	if err != nil {
		fmt.Println(err)
		os.Exit(1)
	}
	f.(func(string))("ana")
}
