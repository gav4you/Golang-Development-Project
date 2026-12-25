#!/bin/sh
set -eu
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false CGO_ENABLED=0
mkdir "${1:?new output directory required}"
d=$(cd "$1" && pwd)
(cd base && sh build.sh "$d/check" 2 1)
cp -R base/seed/src "$d/src"
cp native/main.go "$d/src/native.go"
cp native/visit.go "$d/src/registry/visit.go"
(cd "$d/src" && go build -trimpath -o "$d/visit" .)
for keep in 0 1; do
 for cancel in 0 1; do
  KEEP_STATE=$keep CANCEL=$cancel GODEBUG=inittrace=1 "$d/visit" >"$d/$keep$cancel.txt" 2>"$d/$keep$cancel.trace"
 done
done
if cmp -s "$d/00.txt" "$d/10.txt";then echo 'Missing negative control';exit 1;fi
for v in 1 2; do
 tree=preview
 if [ "$v" = 2 ];then tree=upgrade;fi
 (cd base && "$d/check/catalog" "$d/check/stage/packed/public" "$d/$tree" 2 "$v" visit)
 diff -ru "site/mount/$tree" "$d/$tree/public"
done
(cd base && "$d/check/catalog" "$d/check/stage/packed/public" "$d/site" "${2:-2}" "${3:-1}" visit)
