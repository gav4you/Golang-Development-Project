#!/bin/sh
# Offline lab lane only. Never implicitly install a compiler or fetch a module.
set -eu
export GOENV=off GOFLAGS=-buildvcs=false GOWORK=off GOTOOLCHAIN=local GOPROXY=off CGO_ENABLED=0
: "${GO21:?Go 1.21.13 root}" "${GO27:?Go 1.27.3 root}"
mkdir "${1:?new external directory}"
out=$(cd "$1" && pwd)
esm=$(command -v goesm)
gjs=$(command -v gopherjs)
go version -m "$esm" >"$out/goesm.version"
go version -m "$gjs" >"$out/gopherjs.version"
grep -q 'v0.0.1-beta.9' "$out/goesm.version"
grep -q 'v1.21.1' "$out/gopherjs.version"
test "$(go version)" = "go version go1.26.12 linux/amd64"
printf 'case compiler native_vs_expected JS_vs_native JS_vs_target\n' >"$out/checks"
compare(){ if cmp -s "$1" "$2";then printf same;else printf different;fi; }
for n in 0 2 3 4 7 16 32 33 js;do
 target="$PWD/raw/matrix/$n/want.txt"
 normal=$target
 if test "$n" = js;then normal="$PWD/raw/matrix/0/want.txt";fi
 for tool in host goesm gopherjs;do
  d="$out/$n-$tool"
  mkdir "$d"
  cp -R "raw/matrix/$n/src" "$d/src"
  (
   cd "$d/src"
   case "$tool" in
    host) version=1.26.12;;
    goesm) export GOROOT="$GO27" PATH="$GO27/bin:$PATH";version=1.27.3;;
    gopherjs) export GOROOT="$GO21" PATH="$GO21/bin:$PATH"; version=1.21.13; sed -i 's/^go 1.26.12$/go 1.21/' go.mod;;
   esac
   test "$(go version)" = "go version go$version linux/amd64"
   go list -deps -json . >../packages.json
   go build -trimpath -o ../native .
   GODEBUG=inittrace=1 ../native >../native.txt 2>../init.trace
   case "$tool" in
    goesm) "$esm" build -o ../esm .;;
    gopherjs) "$gjs" build -o ../gopher.js .;;
   esac
  )
  if test "$tool" = host;then
   echo "$n host $(compare "$normal" "$d/native.txt") NA NA" >>"$out/checks"; continue
  fi
  js="$d/esm/div13.js";mode=module
  if test "$tool" = gopherjs;then js="$d/gopher.js";mode=commonjs;fi
  test -s "$js"
  (echo 'globalThis.WebAssembly=undefined;';cat "$js") | node --input-type="$mode" >"$d/js.txt"
  echo "$n $tool $(compare "$normal" "$d/native.txt") $(compare "$d/js.txt" "$d/native.txt") $(compare "$target" "$d/js.txt")" >>"$out/checks"
 done
done
cat "$out/checks"
# Deliberately divergent target must be reviewed irrespective of how the compiler selects files.
awk '$3!="same" || ($2!="host" && ($4!="same" || $5!="same")) {bad=1} END{exit bad}' "$out/checks"
