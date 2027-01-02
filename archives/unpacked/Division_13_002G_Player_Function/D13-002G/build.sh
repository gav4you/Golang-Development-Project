#!/bin/sh
# Offline native gate and Go adapter. Use only the reviewed local fixture tree.
set -eu
export GOWORK=off GOPROXY=off GOTOOLCHAIN=local CGO_ENABLED=0 GOFLAGS=-buildvcs=false
case "$(go version)" in "go version go1.26.12 "*) ;; *) echo 'Need Go 1.26.12'; exit 1;; esac
mkdir "${1:?fresh output directory}"
out=$(cd "$1" && pwd)
go build -trimpath -o "$out/split" ./cmd/split
for c in order override; do
 d="$out/$c"; mkdir "$d"
 (cd "archive/$c/src"; go build -trimpath -o "$d/native" .)
 GODEBUG=inittrace=1 "$d/native" > "$d/native.txt" 2>"$d/inittrace.txt"
 cmp "$d/native.txt" "archive/$c/native.txt"
 js="archive/$c/div13.js"
 if [ -n "${GO27:-}" ];then
  (export GOROOT="$GO27" PATH="$GO27/bin:$PATH"
   go version | grep 'go1.27.3'
   go version -m "$(command -v goesm)" > "$d/compiler.txt"
   grep -F 'v0.0.1-beta.9' "$d/compiler.txt"
   cd "archive/$c/src"; go run . > "$d/native27.txt"
   cmp "$d/native27.txt" "$d/native.txt"
   goesm build -o "$d/esm" .)
  cmp "$js" "$d/esm/div13.js"
  js="$d/esm/div13.js"
 fi
 for spec in bundle:bundle auto:split; do
  target="$d/${spec#*:}"
  "$out/split" "$c" "$js" "$d/native.txt" "${spec%:*}" "$target"
  diff -r "sites/$c/${spec#*:}/public" "$target/public"
 done
done
if "$out/split" order archive/unordered/div13.js "$out/order/native.txt" auto "$out/negative" > "$out/reject.log" 2>&1;then exit 1;fi
grep 'unreviewed JS or native output' "$out/reject.log"
test ! -e "$out/negative"
