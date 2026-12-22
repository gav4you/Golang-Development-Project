#!/bin/sh
set -eu
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false CGO_ENABLED=0
case "$(go version)" in "go version go1.26.12 "*) ;; *) echo "Use Go 1.26.12";exit 1;; esac
mkdir "${1:?new destination required}"
out=$(cd "$1" && pwd)
go build -trimpath -o "$out/split" ./cmd/split
(cd seed/src && go build -trimpath -o "$out/native" .)
GODEBUG=inittrace=1 "$out/native" >"$out/native.txt" 2>"$out/inittrace.txt"
cmp seed/native.txt "$out/native.txt"
"$out/split" override seed/div13.js "$out/native.txt" auto "$out/module"
"$out/split" override seed/div13.js "$out/native.txt" packed "$out/packed"
for m in module packed;do diff -ru "sites/$m/public" "$out/$m/public";done
cp seed/div13.js "$out/changed.js"
printf '\n' >> "$out/changed.js"
if "$out/split" override "$out/changed.js" "$out/native.txt" packed "$out/bad" >"$out/reject.log" 2>&1;then exit 1;fi
grep -q 'unreviewed JS or native output' "$out/reject.log"
test ! -e "$out/bad"
