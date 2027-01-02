// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:int64:")
	var x int64=9223372036854775807; x++; var y int64=9007199254740993; fmt.Printf("%d,%d",x,y)
	fmt.Println()
}
