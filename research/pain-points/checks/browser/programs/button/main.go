//go:build js && wasm

// Command button puts one button on the page that counts its clicks.
// ../../button.js is the same page in JavaScript.
package main

import "syscall/js"

func main() {
	document := js.Global().Get("document")
	button := document.Call("createElement", "button")
	button.Set("textContent", 0)
	clicks := 0
	button.Call("addEventListener", "click", js.FuncOf(func(js.Value, []js.Value) any {
		clicks++
		button.Set("textContent", clicks)
		return nil
	}))
	document.Get("body").Call("append", button)
	select {}
}
