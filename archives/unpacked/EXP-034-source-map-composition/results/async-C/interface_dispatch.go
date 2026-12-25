// build context
package main

import (
	"fmt"
)

type S interface{Triple() int}; type Counter struct{N int}; func(c Counter) Triple() int{return c.N*3}

func main() {
	fmt.Print("QUAL:interface_dispatch:")
	var a S=Counter{4}; n:=a.Triple(); _,ok:=a.(Counter); if ok {fmt.Printf("%d,ok",n)} else {fmt.Printf("%d,bad",n)}
	fmt.Println()
}
