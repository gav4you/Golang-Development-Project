// build context
package main

import (
	"fmt"
)

func last[T any](v []T)T{return v[len(v)-1]}

func main() {
	fmt.Print("QUAL:generics:")
	fmt.Printf("%d,%s",last([]int{2,9}),last([]string{"a","hello"}))
	fmt.Println()
}
