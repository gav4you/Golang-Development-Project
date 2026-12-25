// Pending end-to-end check. Requires the pinned GopherJS toolchain.
package main

import "github.com/gopherjs/gopherjs/js"

func main() {
	js.Global.Set("typedEcho", func(b []byte) []byte { return b })
	js.Global.Set("dynamicEcho", func(x interface{}) []byte {
		b, ok := x.([]byte)
		if !ok {
			return nil
		}
		return b
	})
	const start = 6144
	const end = start + 4096
	store := make([]byte, 12607500)
	store[start-1], store[end] = 171, 215
	for i := start; i < end; i++ {
		store[i] = byte((i-start)*13 + 41)
	}
	js.Global.Set("original", store)
	js.Global.Set("limited", store[start:end:end])
	js.Global.Set("copied", append([]byte(nil), store[start:end]...))
}
