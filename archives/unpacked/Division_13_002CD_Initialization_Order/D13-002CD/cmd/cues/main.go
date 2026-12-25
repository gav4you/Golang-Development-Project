// Build a deterministic synthetic caption index for the positive size control.
package main

import (
	"crypto/sha256"
	"fmt"
	"strings"
)

func main() {
	var b strings.Builder
	for i := 0; i < 100; i++ {
		fmt.Fprintf(&b, " [%03d:%x]", i*10, sha256.Sum256([]byte(fmt.Sprint(i))))
	}
	fmt.Printf("package player\nimport \"example.org/div13/registry\"\nfunc Start()string{registry.CountPlay();return \"Ready \"+registry.Trace()+%q}\n", b.String())
}
