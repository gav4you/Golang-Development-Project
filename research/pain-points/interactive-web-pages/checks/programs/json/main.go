//go:build js && wasm

package main

import (
	"encoding/json"
	"syscall/js"
)

type post struct {
	ID   int    `json:"id"`
	Text string `json:"text"`
}

func main() {
	js.Global().Set("run", js.FuncOf(func(_ js.Value, args []js.Value) any {
		var posts []post
		if err := json.Unmarshal([]byte(args[0].String()), &posts); err != nil {
			return err.Error()
		}
		return len(posts)
	}))
	select {}
}
