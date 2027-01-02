// Every result here is wrong, and Go says nothing.
package main

import (
	"fmt"
	"math"
	"math/big"
)

func main() {
	followers := int64(5_000_000_000)
	fmt.Println("5,000,000,000 in 32 bits:", int32(followers))

	left := uint(3)
	fmt.Println("3 - 4, never below zero:", left-4 > 1_000_000)

	var lowest int64 = math.MinInt64
	fmt.Println("the lowest number without its sign:", -lowest)

	views := math.MaxInt
	views++
	fmt.Println("one view more than the most:", views < 0)

	price, sum := 0.1, 0.0
	for range 10 {
		sum += price
	}
	fmt.Println("ten times 0.10 is 1.00:", sum == 1)
	fmt.Println("3 at 1.10:", 3*price*11)
	fmt.Printf("2.675 with two places: %.2f\n", 2.675)

	exact := big.NewRat(11, 10)
	fmt.Println("the exact kind of number that Go has shows 1.10 as", exact)
}
