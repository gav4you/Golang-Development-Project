// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:defer_recover:")
	func(){defer func(){if recover()!=nil{fmt.Print("caught,")}}(); panic("test")}(); fmt.Print("after")
	fmt.Println()
}
