// Pending GopherJS-only diagnostic. Run with before.js loaded first.
package main

import "github.com/gopherjs/gopherjs/js"

func main() {
	const start = 6144
	const end = start + 4096
	store := make([]byte, 12607500)
	store[0], store[start-1], store[end] = 99, 171, 215
	for i := start; i < end; i++ {
		store[i] = byte((i-start)*13 + 41)
	}
	inspect := func(label string, b []byte) {
		store[start] = 41
		js.Global.Call("inspectSlice", label, b, len(b), cap(b))
		println(label, "Go byte after JavaScript mutation", int(store[start]))
		store[start] = 41
	}
	inspect("ordinary", store[start:end])
	inspect("cap-limited", store[start:end:end])
	inspect("copied", append([]byte(nil), store[start:end]...))
}
