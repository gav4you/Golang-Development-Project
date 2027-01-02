// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:defer_lifo:")
	func(){defer fmt.Print(1);defer fmt.Print(2);fmt.Print(3)}()
	fmt.Println()
}
