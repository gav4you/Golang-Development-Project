// Calls one function of a C library.
package main

// #cgo LDFLAGS: -lm
// #include <math.h>
import "C"

import "fmt"

func main() { fmt.Println("the long side of a triangle with 3 and 4 is", C.hypot(3, 4)) }
