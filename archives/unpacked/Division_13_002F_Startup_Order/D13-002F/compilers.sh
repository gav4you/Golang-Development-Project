#!/bin/sh
# Additional lab lane using already installed full compilers. No online downloads.
set -eu
export GOFLAGS=-buildvcs=false GOWORK=off GOTOOLCHAIN=local GOPROXY=off CGO_ENABLED=0
: "${GO21:?absolute Go 1.21.13 SDK root}" "${GO27:?absolute Go 1.27.3 SDK root}"
mkdir "$1"; dest=$(cd "$1" && pwd)
GOESM=$(command -v goesm)
GOPHER=$(command -v gopherjs)
go version -m "$GOESM" > "$dest/goesm-version.txt"
go version -m "$GOPHER" > "$dest/gopher-version.txt"
grep -q 'v0.0.1-beta.9' "$dest/goesm-version.txt"
grep -q 'v1.21.1' "$dest/gopher-version.txt"
echo 'case compiler native_vs_path js_vs_native js_vs_path' > "$dest/status.txt"
for src in variants/*; do
 c=$(basename "$src")
 case "$c" in empty|empty-fixed|retained) spec=m.expected;; *) spec=native.txt;; esac
 for tool in goesm gopherjs;do
  d=$dest/$c-$tool
  mkdir "$d"; cp -R "$src" "$d/src"
  if [ "$tool" = goesm ]; then
   (cd "$d/src"; export GOROOT="$GO27" PATH="$GO27/bin:$PATH";go version|grep 'go1.27.3';go run . >../native.txt; "$GOESM" build -o ../esm .)
   js=$d/esm/div13.js; type=module
  else
   sed -i 's/go 1.26.12/go 1.21/' "$d/src/go.mod"
   (cd "$d/src"; export GOROOT="$GO21" PATH="$GO21/bin:$PATH";go version |grep 'go1.21.13';go run . >../native.txt;"$GOPHER" build -o ../gopher.js .)
   js=$d/gopher.js;type=commonjs
  fi
  (echo "Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});";cat "$js") | node --input-type="$type" > "$d/js.txt"
  check_match(){ if cmp -s "$1" "$2"; then echo match;else echo diff;fi; }
  echo "$c $tool $(check_match "$d/native.txt" "$spec") $(check_match "$d/js.txt" "$d/native.txt") $(check_match "$d/js.txt" "$spec")" >> "$dest/status.txt"
 done
done
cat "$dest/status.txt"
awk '$1 ~ /-fixed$/ && ($3!="match" || $4!="match" || $5!="match") {exit 1}' "$dest/status.txt"
