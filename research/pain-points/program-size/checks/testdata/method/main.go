// The linker leaves out methods that nobody calls. A program that calls one by
// a name that it only knows at run time keeps all of them.
package main

import (
	"net/http"
	"reflect"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if m := reflect.ValueOf(r).MethodByName(r.URL.Path[1:]); m.IsValid() {
			w.Write([]byte("hello"))
		}
	})
	http.ListenAndServe("localhost:8080", nil)
}
