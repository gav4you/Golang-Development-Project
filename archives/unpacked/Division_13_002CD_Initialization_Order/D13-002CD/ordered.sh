#!/bin/sh
set -eu
export GOFLAGS=-buildvcs=false GOWORK=off GOTOOLCHAIN=local GOPROXY=off
d=$1/$2
mkdir "$d"
for c in order override; do
 mkdir "$d/$c"
 cp -R "$1/$c/src" "$d/$c/src"
 go run ./cmd/sequence "$1/$c/auto/report.json" "$d/$c/src" "$2"
 (cd "$d/$c/src";go run . >../native.txt; ../../../builder auto ../auto)
 cmp "$d/$c/native.txt" "$1/$c/native.txt"
done
sh compare.sh "$d"
