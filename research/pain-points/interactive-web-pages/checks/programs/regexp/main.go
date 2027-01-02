//go:build js && wasm

package main

import (
	"regexp"
	"syscall/js"
)

func main() {
	js.Global().Set("run", js.FuncOf(func(_ js.Value, args []js.Value) any {
		return regexp.MustCompile(args[0].String()).MatchString(args[1].String())
	}))
	select {}
}
