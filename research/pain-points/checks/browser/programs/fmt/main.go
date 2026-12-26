//go:build js && wasm

package main

import (
	"fmt"
	"syscall/js"
)

func main() {
	js.Global().Set("run", js.FuncOf(func(_ js.Value, args []js.Value) any {
		return fmt.Sprintf("%d %s", args[0].Int(), args[1].String())
	}))
	select {}
}
