// build context
package main

import (
	"fmt"
)



func main() {
	fmt.Print("QUAL:slice_alias:")
	a:=[]int{1,2,3}; b:=a[1:]; b[0]=8; c:=append(b,7); fmt.Printf("%d,%d,%d",a[1],b[0],c[2])
	fmt.Println()
}
