#!/bin/sh
# Fresh output outside the kit. No network, npm, Node or Wasm.
set -eu
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false CGO_ENABLED=0
case "$(go version)" in "go version go1.26.12 "*) ;; *) echo "Need Go 1.26.12";exit 1;; esac
mkdir "${1:?new destination}"
out=$(cd "$1" && pwd)
go build -trimpath -o "$out/check" ./cmd/check
go build -trimpath -o "$out/split" ./cmd/split
go version > "$out/version.txt"
for f in cases/*/src; do
 parent=${f%/src}
 name=${parent#cases/}
 d="$out/$name";mkdir "$d"
 (cd "$f";"$out/check" > "$d/decision.json";go build -trimpath -o "$d/native" .)
 GODEBUG=inittrace=1 "$d/native" > "$d/native.txt" 2>"$d/inittrace.txt"
 cmp "$parent/expected.txt" "$d/native.txt"
 case "$name" in direct|pure*|comment*) mode=split;; *) mode=bundle;; esac
 grep -F "\"policy\":\"$mode\"" "$d/decision.json" || exit 1
done
# Only the archived direct case is pinned in the Go adapter.
"$out/split" override seed/div13.js "$out/direct/native.txt" auto "$out/page"
diff -r sites/direct/public "$out/page/public"
if "$out/split" override cases/init1/twin.js "$out/init1/native.txt" auto "$out/bad" >"$out/rejection.log" 2>&1;then exit 1;fi
grep 'unreviewed JS or native output' "$out/rejection.log"
test ! -e "$out/bad"
