// build context
package main

import (
	"fmt"
)

type Point struct{X int}

func main() {
	fmt.Print("QUAL:struct_copy:")
	a:=Point{1}; b:=a; b.X=9; fmt.Printf("%d,%d",a.X,b.X)
	fmt.Println()
}
