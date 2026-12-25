// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:utf8:")
	s:="ש🚀é"; fmt.Printf("%d,%d,%d",len(s),len([]rune(s)),s[0])
	fmt.Println()
}
