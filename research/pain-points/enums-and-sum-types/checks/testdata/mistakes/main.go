// Nothing here is a valid colour or a complete switch, and Go accepts it all.
package main

import (
	"encoding/json"
	"fmt"
)

type color int

const (
	red color = iota
	green
	blue
)

func name(c color) string {
	switch c {
	case red:
		return "red"
	case green:
		return "green"
	}
	return "" // blue was forgotten
}

type paint struct {
	Color color
}

func main() {
	var unknown color = 99
	fmt.Println("a colour that doesn't exist:", unknown)

	fmt.Println("arithmetic with colours:", green+blue)

	fmt.Printf("the name of blue: %q\n", name(blue))

	var p paint
	fmt.Println("nobody chose a colour, and it's:", name(p.Color))

	err := json.Unmarshal([]byte(`{"Color": 42}`), &p)
	fmt.Println("from outside:", p.Color, err)
}
