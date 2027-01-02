#!/bin/sh
set -eu
export GOPROXY=off GOTOOLCHAIN=local GOWORK=off GOFLAGS=-buildvcs=false
case "$(go version)" in "go version go1.26.12 "*) ;; *) echo "Go 1.26.12 required for exact replay"; exit 1;; esac
mkdir "$1"
dest=$(cd "$1" && pwd)
go build -trimpath -o "$dest/builder" build.go
go build -trimpath -o "$dest/export" ./cmd/export
(cd src; go run . > "$dest/native.txt"; "$dest/builder" leaf "$dest/leaf")
cmp "$dest/native.txt" native.txt
for mode in token data; do
 "$dest/export" "$dest/leaf" "$mode" "$dest/$mode"
 diff -r "site/$mode" "$dest/$mode/public"
done
cp -R "$dest/leaf" "$dest/control"
for f in "$dest"/control/action-*.js; do echo altered >> "$f"; done
if "$dest/export" "$dest/control" data "$dest/bad" 2>"$dest/control.log"; then exit 1; fi
grep -q 'unreviewed input' "$dest/control.log"
