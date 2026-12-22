#!/bin/sh
# Run from the kit root. No JavaScript tools required.
set -eu
export GOPROXY=off GOFLAGS=-buildvcs=false GOTOOLCHAIN=local GOWORK=off
mkdir "$1"
out=$(cd "$1" && pwd)
go build -trimpath -o "$out/builder" build.go
for caseid in order override barrier; do
 if [ "$caseid" = barrier ]; then src=witness/src; else src=evidence/build/$caseid/src; fi
 mkdir "$out/$caseid"
 cp -R "$src" "$out/$caseid/src"
 (cd "$out/$caseid/src"
  go run . >../native.txt
  for mode in auto bundle packages dfs; do
   "$out/builder" "$mode" "../$mode"
  done)
 if [ "$caseid" = barrier ]; then
  cmp "$out/$caseid/native.txt" witness/model.expected
  diff -r "$out/$caseid/auto" witness/auto
 else
  cmp "$out/$caseid/native.txt" "$src/../native.txt"
  diff -r "$out/$caseid/auto" "$src/../auto"
 fi
done
