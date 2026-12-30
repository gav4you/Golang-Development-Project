// Server is a web server with two pages that panic, each in its own way.
package main

import (
	"fmt"
	"net"
	"net/http"
	"time"
)

var prices map[string]int // nobody has made it

func main() {
	http.HandleFunc("/slow", func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(time.Second)
		fmt.Fprint(w, "done")
	})
	http.HandleFunc("/itself", func(w http.ResponseWriter, r *http.Request) {
		prices["tea"] = 3
	})
	http.HandleFunc("/goroutine", func(w http.ResponseWriter, r *http.Request) {
		defer func() { recover() }() // catches nothing from the goroutine
		go func() { prices["tea"] = 3 }()
		time.Sleep(time.Second)
	})
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		panic(err)
	}
	fmt.Println(l.Addr())
	panic(http.Serve(l, nil))
}
