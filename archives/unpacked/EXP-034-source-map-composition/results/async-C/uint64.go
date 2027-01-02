// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:uint64:")
	var x uint64=18446744073709551615; fmt.Printf("%d,%d",x+1,x)
	fmt.Println()
}
