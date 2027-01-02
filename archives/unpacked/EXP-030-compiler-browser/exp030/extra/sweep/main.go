package main

import (
	"fmt"
	"math"
)

func read(s string) uint64 {
	var x uint64
	for i := 0; i < len(s); i++ {
		c := s[i] - '0'
		if c > 9 {
			c -= 39
		}
		x = (x << 4) | uint64(c)
	}
	return x
}
func narrow(x uint64) float32 {
	if x < 1<<53 {
		return float32(x)
	}
	t := x >> 11
	if x&2047 != 0 {
		t |= 1
	}
	return float32(float64(t) * 2048)
}
func main() {
	total, raw, staged, fixed, distinct := 0, 0, 0, 0, 0
	for i := 0; i < len(data); i += 33 {
		x := read(data[i+1 : i+17])
		want := uint32(read(data[i+17 : i+25]))
		via := uint32(read(data[i+25 : i+33]))
		var a, b, c float32
		if data[i] == '-' {
			n := -int64(x)
			a = float32(n)
			b = float32(float64(n))
			c = -narrow(x)
		} else {
			a = float32(x)
			b = float32(float64(x))
			c = narrow(x)
		}
		total++
		if want != via {
			distinct++
		}
		if math.Float32bits(a) != want {
			raw++
		}
		if math.Float32bits(b) != via {
			staged++
		}
		if math.Float32bits(c) != want {
			fixed++
		}
	}
	fmt.Printf("QUAL:sweep:%d,%d,%d,%d,%d\n", total, distinct, raw, staged, fixed)
}
