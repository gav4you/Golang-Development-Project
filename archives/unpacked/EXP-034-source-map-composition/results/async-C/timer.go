// build context
package main

import (
	"fmt"
	"time"
)



func main() {
	fmt.Print("QUAL:timer:")
	<-time.After(time.Millisecond);fmt.Print("fired")
	fmt.Println()
}
