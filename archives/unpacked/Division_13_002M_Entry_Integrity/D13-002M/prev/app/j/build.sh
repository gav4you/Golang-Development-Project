#!/bin/sh
set -eu
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false CGO_ENABLED=0
mkdir "${1:?new directory}"
d=$(cd "$1" && pwd)
(cd prior && sh build.sh "$d/i")
cp oracle.go "$d/i/src/native.go"
(cd "$d/i/src" && go build -trimpath -o "$d/oracle" .)
GODEBUG=inittrace=1 "$d/oracle" > "$d/native.txt" 2>"$d/init.trace"
cmp raw/expected.txt "$d/native.txt"
for v in 1 2;do
 tree=preview
 if [ "$v" = 2 ];then tree=upgrade;fi
 (cd prior/base && "$d/i/check/catalog" "$d/i/check/stage/packed/public" "$d/$tree" 2 "$v" guard)
 diff -ru "site/both/$tree" "$d/$tree/public"
done
(cd prior/base && "$d/i/check/catalog" "$d/i/check/stage/packed/public" "$d/site" "${2:-2}" "${3:-1}" guard)
