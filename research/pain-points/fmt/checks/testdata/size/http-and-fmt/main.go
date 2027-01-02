package main

import (
	"fmt"
	"net/http"
	"os"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintf(w, "%d items\n", len(os.Args))
	})
	http.ListenAndServe("localhost:8080", nil)
}
