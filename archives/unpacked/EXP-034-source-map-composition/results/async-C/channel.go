// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:channel:")
	c:=make(chan int); go func(){c<-42;close(c)}(); v:=<-c; _,ok:=<-c; fmt.Printf("%d,%t",v,ok)
	fmt.Println()
}
