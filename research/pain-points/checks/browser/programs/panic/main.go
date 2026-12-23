//go:build js && wasm

// Command panic has two functions, and one of them has a bug.
package main

import "syscall/js"

func main() {
	var items []string
	js.Global().Set("bad", js.FuncOf(func(js.Value, []js.Value) any { return items[3] }))
	js.Global().Set("good", js.FuncOf(func(js.Value, []js.Value) any { return "works" }))
	select {}
}
