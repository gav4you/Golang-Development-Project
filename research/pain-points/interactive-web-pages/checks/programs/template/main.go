//go:build js && wasm

package main

import (
	"html/template"
	"strings"
	"syscall/js"
)

func main() {
	page := template.Must(template.New("page").Parse("<p>{{.}}</p>"))
	js.Global().Set("run", js.FuncOf(func(_ js.Value, args []js.Value) any {
		var b strings.Builder
		page.Execute(&b, args[0].String())
		return b.String()
	}))
	select {}
}
