package main

import (
	"crypto/sha256"
	"fmt"
	"os"
	"strconv"
	"strings"

	"example.org/div13/course"
	"example.org/div13/registry"
)

func main() {
	begin := registry.NewVisitFactory()
	for n, pair := range [][2]int{{1,1},{2,1},{1,2},{1,1}} {
		c, rev := pair[0], pair[1]
		if os.Getenv("KEEP_STATE") != "1" { begin() }
		fmt.Printf("Course %d %s\n", c, registry.Trace())
		if n==0 && os.Getenv("CANCEL")=="1" { continue }
		for i:=0; i<2; i++ {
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
}
