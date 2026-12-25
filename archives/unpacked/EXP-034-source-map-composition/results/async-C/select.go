// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:select:")
	c:=make(chan int,1);c<-7;select{case n:=<-c:fmt.Print(n);default:fmt.Print("bad")}
	fmt.Println()
}
