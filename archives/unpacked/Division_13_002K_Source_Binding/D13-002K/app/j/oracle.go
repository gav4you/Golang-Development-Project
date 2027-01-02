package main

import (
	"crypto/sha256"
	"fmt"
	
	"strconv"
	"strings"

	"example.org/div13/course"
	"example.org/div13/registry"
)

func main() {
	begin := registry.NewVisitFactory()
	total := 0
 for _, pair := range [][3]int{{1,1,1},{1,2,0},{2,1,2},{2,2,1},{2,1,2}} {
		c, rev := pair[0], pair[1]
		begin()
		fmt.Printf("Course %d %s\n", c, registry.Trace())
		
		for i:=0; i<pair[2]; i++ {
 total++
			if c==1 && rev==1 {
				fmt.Println(course.Play())
				continue
			}
			registry.CountPlay()
			var s strings.Builder
			s.WriteString("Ready "+registry.Dispatch())
			for j:=0; j<100; j++ {
				x:=strconv.Itoa(100*(c-1)+j)
				if rev==2 && j==0 { x+="edit" }
				fmt.Fprintf(&s," [%03d:%x]",10*j,sha256.Sum256([]byte(x)))
			}
			fmt.Println(s.String())
		}
	}
fmt.Println(total)
}
