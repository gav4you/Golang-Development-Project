//go:build js && wasm

// Command empty does nothing: the least that any Go page downloads.
package main

func main() { select {} }
