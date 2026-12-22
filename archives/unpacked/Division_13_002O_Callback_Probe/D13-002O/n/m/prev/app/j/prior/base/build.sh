#!/bin/sh
set -eu
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false CGO_ENABLED=0
mkdir "${1:?new destination required}"
out=$(cd "$1" && pwd)
sh stage.sh "$out/stage"
go build -trimpath -o "$out/catalog" ./cmd/catalog
 "$out/catalog" samples "$out/parity"
for i in 1 2;do
 "$out/catalog" "$out/stage/packed/public" "$out/test$i" 2 "$i"
done
diff -ru preview "$out/test1/public"
diff -ru upgrade "$out/test2/public"
"$out/catalog" "$out/stage/packed/public" "$out/site" "${2:-2}" "${3:-1}"
