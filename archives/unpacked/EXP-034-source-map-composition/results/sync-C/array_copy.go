// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:array_copy:")
	a:=[2]int{1,2}; b:=a; b[0]=7; fmt.Printf("%d,%d",a[0],b[0])
	fmt.Println()
}
