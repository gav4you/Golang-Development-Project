//go:build js && wasm

package main

import (
	"net/url"
	"syscall/js"
)

func main() {
	js.Global().Set("run", js.FuncOf(func(_ js.Value, args []js.Value) any {
		u, err := url.Parse(args[0].String())
		if err != nil {
			return ""
		}
		return u.Host
	}))
	select {}
}
