package main

import (
    "fmt"
    "math"
)

//go:noinline
func signed(x int64) (uint32, uint32) {
    return math.Float32bits(float32(x)), math.Float32bits(float32(float64(x)))
}

//go:noinline
func unsigned(x uint64) (uint32, uint32) {
    return math.Float32bits(float32(x)), math.Float32bits(float32(float64(x)))
}

var s = []int64{9007199791611905, -9007199791611905, 9007200865353727, -9223372036854775808}
var u = []uint64{9007199791611904, 9007199791611905, 18446743523953737727, 18446744073709551615}

func main() {
    fmt.Print("QUAL:f32_narrow:")
    for _, x := range s {
        a, b := signed(x)
        fmt.Printf("%08x/%08x,", a, b)
    }
    for i, x := range u {
        if i != 0 {
            fmt.Print(",")
        }
        a, b := unsigned(x)
        fmt.Printf("%08x/%08x", a, b)
    }
    fmt.Println()
}
