package main

import (
	"html/template"
	"net/http"
)

var page = template.Must(template.New("").Parse("<p>hello {{.}}</p>"))

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { page.Execute(w, r.URL.Path) })
	http.ListenAndServe("localhost:8080", nil)
}
