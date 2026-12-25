// build context
package main

import (
	"fmt"
)

type Point struct{X int}

func main() {
	fmt.Print("QUAL:pointer:")
	a:=Point{1}; p:=&a; p.X=9; fmt.Printf("%d,%d",a.X,p.X)
	fmt.Println()
}
