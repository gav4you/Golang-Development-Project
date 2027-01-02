// build context
package main

import (
	"fmt"
)

func acc()func(int)int{n:=0; return func(x int)int{n+=x;return n}}

func main() {
	fmt.Print("QUAL:closure:")
	f:=acc(); fmt.Printf("%d,%d",f(3),f(3))
	fmt.Println()
}
