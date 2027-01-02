// build context
package main

import (
	"fmt"
	"encoding/json"
)



func main() {
	fmt.Print("QUAL:json:")
	b,e:=json.Marshal(struct{N int `json:"n"`}{7});if e!=nil{panic(e)};fmt.Print(string(b))
	fmt.Println()
}
