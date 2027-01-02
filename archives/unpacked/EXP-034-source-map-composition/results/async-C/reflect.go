// build context
package main

import (
	"fmt"
	"reflect"
)

type Point struct{N int}

func main() {
	fmt.Print("QUAL:reflect:")
	p:=Point{9};r:=reflect.ValueOf(p);t:=r.Type().Field(0); fmt.Printf("%s,%s,%d",t.Name,t.Type.Kind(),r.Field(0).Int())
	fmt.Println()
}
