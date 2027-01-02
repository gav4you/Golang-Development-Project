#!/bin/sh
set -eu
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOFLAGS=-buildvcs=false CGO_ENABLED=0
mkdir "${1:?new directory required}"
out=$(cd "$1" && pwd)
(cd j && sh build.sh "$out/check" 2 1)
cd j/prior/base
tool="$out/check/i/check/catalog"
src="$out/check/i/check/stage/packed/public"
"$tool" "$src" "$out/v1" 2 1 select 1 1797757200
"$tool" "$src" "$out/v2" 2 2 select 2 1797757210
diff -ru ../../../preview/public "$out/v1/public"
diff -ru ../../../upgrade/public "$out/v2/public"
"$tool" "$src" "$out/site" "${2:-2}" "${3:-1}" select "${4:?publication number}" "${5:?issued unix seconds}"
