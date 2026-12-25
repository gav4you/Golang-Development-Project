package main

import "strings"

// Apply only to the previously verified, byte-pinned 004A fixture.
func visit(code []byte) []byte {
	pre, body, ok := strings.Cut(string(code), "{\nconst {course,revision,cues:hash}")
	require(ok && strings.HasSuffix(body, "reset();\n}\n"), "missing control boundary")
	body = strings.Replace(strings.TrimSuffix(body, "}\n"), "if(active)return;", "if(disposed||active)return;", 1)
	next := []byte(pre + string(read("../mount.js")) + "const {course,revision,cues:hash}" + body + string(read("../dispose.js")))
	require(hash(next) == "fcedcf6e9bc11980a8206e65c1fb54b33796ee90ccff6678eea1cf09a2241303", "unreviewed visit code")
	return next
}

func guarded(code []byte) []byte {
	s := strings.Replace(string(code), "CountPlay();return", "CountPlay();committedPlays++;return", 1)
	out := append([]byte(s), read("../../routes.js")...)
	require(hash(out) == "5684c50a4cdffc4d0076b7c2eb706919ee32d61fcd98043bbbaf13f4b35c9b69", "unreviewed navigation code")
	return out
}
