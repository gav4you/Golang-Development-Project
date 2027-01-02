// Five makes one of five mistakes that end a program.
package main

import (
	"os"
	"strconv"
)

type order struct{ customer *struct{ name string } }

func main() {
	n, _ := strconv.Atoi(os.Args[1])
	switch n {
	case 1: // writes into a map that nobody has made
		var prices map[string]int
		prices["tea"] = 3
	case 2: // asks for the name of nobody
		var o order
		println(o.customer.name)
	case 3: // takes the fourth of three
		list := []int{1, 2, 3}
		println(list[n])
	case 4: // closes something twice
		done := make(chan bool)
		close(done)
		close(done)
	case 5: // takes a text for a number
		var answer any = "5"
		println(answer.(int))
	}
}
