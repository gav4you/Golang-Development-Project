// Gives C an address that leads to another address in Go's memory.
package main

// struct names { char **list; };
// static int count(struct names *n) { return n->list != 0; }
import "C"

import "fmt"

func main() {
	list := make([]*C.char, 1)
	name := C.char('a')
	list[0] = &name
	fmt.Println(C.count(&C.struct_names{list: &list[0]}))
}
