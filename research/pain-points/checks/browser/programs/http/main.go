//go:build js && wasm

package main

import (
	"io"
	"net/http"
	"syscall/js"
)

func main() {
	js.Global().Set("run", js.FuncOf(func(_ js.Value, args []js.Value) any {
		url, done := args[0].String(), args[1]
		go func() {
			resp, err := http.Get(url)
			if err != nil {
				done.Invoke(err.Error())
				return
			}
			defer resp.Body.Close()
			b, _ := io.ReadAll(resp.Body)
			done.Invoke(len(b))
		}()
		return nil
	}))
	select {}
}
