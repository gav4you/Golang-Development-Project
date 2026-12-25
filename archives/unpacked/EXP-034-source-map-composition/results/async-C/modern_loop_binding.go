// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:modern_loop_binding:")
	var fs []func()int; for i:=0;i<3;i++{fs=append(fs,func()int{return i})};for _,f:=range fs{fmt.Print(f())}
	fmt.Println()
}
