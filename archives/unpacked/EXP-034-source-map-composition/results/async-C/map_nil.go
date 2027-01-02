// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:map_nil:")
	var m map[string]int; v,ok:=m["x"]; n:=map[string]int{"x":5}; w,yes:=n["x"]; fmt.Printf("%t,%t,%d,%t,%d,%t",m==nil,n==nil,v,ok,w,yes)
	fmt.Println()
}
