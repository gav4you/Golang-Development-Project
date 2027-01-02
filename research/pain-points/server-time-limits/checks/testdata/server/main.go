// Server is a web server with the time limits that its arguments name, and
// none otherwise. It prints its address, and at /numbers how many visitors it
// holds and how much memory it takes.
package main

import (
	"flag"
	"fmt"
	"io"
	"net"
	"net/http"
	"runtime"
	"sync/atomic"
)

func main() {
	head := flag.Duration("head", 0, "time limit for the head of a request")
	whole := flag.Duration("whole", 0, "time limit for the whole request")
	flag.Parse()

	var visitors atomic.Int64
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		io.Copy(io.Discard, r.Body)
	})
	mux.HandleFunc("/numbers", func(w http.ResponseWriter, r *http.Request) {
		runtime.GC()
		var m runtime.MemStats
		runtime.ReadMemStats(&m)
		fmt.Fprint(w, visitors.Load(), m.HeapInuse+m.StackInuse)
	})
	server := &http.Server{
		Handler:           mux,
		ReadHeaderTimeout: *head,
		ReadTimeout:       *whole,
		ConnState: func(_ net.Conn, s http.ConnState) {
			switch s {
			case http.StateNew:
				visitors.Add(1)
			case http.StateClosed:
				visitors.Add(-1)
			}
		},
	}
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		panic(err)
	}
	fmt.Println(l.Addr())
	panic(server.Serve(l))
}
