package main

import (
	"net/http"
	"os"
	"strconv"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(strconv.Itoa(len(os.Args)) + " items\n"))
	})
	http.ListenAndServe("localhost:8080", nil)
}
