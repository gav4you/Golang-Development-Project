// Apply only to a fresh copy of this fixture.
package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

const prefix = "example.org/div13/"

func check(e error) {
	if e != nil {
		panic(e)
	}
}
func main() {
	data, e := os.ReadFile(os.Args[1])
	check(e)
	var r struct{ Order, Effects []string }
	check(json.Unmarshal(data, &r))
	if os.Args[3] == "effects" {
		r.Order = r.Effects
	}
	for i, n := range r.Order {
		name := strings.TrimPrefix(n, prefix)
		if i == 0 {
			continue
		}
		if !strings.HasPrefix(n, prefix) || strings.ContainsAny(name, "/.") {
			panic("fixture only")
		}
		path := filepath.Join(os.Args[2], name, "zz_order.go")
		f, e := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0644)
		check(e)
		_, e = fmt.Fprintf(f, "package %s\nimport _ %q\n", name, r.Order[i-1])
		check(e)
		check(f.Close())
	}
}
