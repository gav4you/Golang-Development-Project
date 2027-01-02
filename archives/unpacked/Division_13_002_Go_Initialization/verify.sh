#!/bin/sh
set -eu
build=$1
for f in pure init global indirect shared cues cuesinit; do
 for mode in auto bundle eligible unsafe; do
  diff -r "evidence/build/$f/$mode" "$build/$f/$mode"
 done
 cmp "evidence/build/$f/native.txt" "$build/$f/native.txt"
done
grep -q 'unsupported .*GoStmt' "$build/unsupported/error"
test ! -d "$build/unsupported/auto"
echo "Static output and native oracles match."
