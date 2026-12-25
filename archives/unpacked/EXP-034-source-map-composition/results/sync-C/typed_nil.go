// build context
package main

import (
	"fmt"
)

type Point struct{X int}

func main() {
	fmt.Print("QUAL:typed_nil:")
	var p *Point; var i any=p; _,ok:=i.(*Point); fmt.Printf("%t,%t",i==nil,ok)
	fmt.Println()
}
