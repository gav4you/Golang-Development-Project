#!/bin/sh
set -eu
mkdir "$1"
pids=""
for mode in original graph page slice;do
 for root in repo root;do
  base=/
  if test "$root" = repo;then base=/repo/;fi
  timeout 90 node route.mjs "$base" "$1/$mode-$root.json" "$2/$mode" "${3:-30000}" &
  pids="$pids $!"
 done
done
fail=0
for p in $pids;do wait "$p" || fail=1;done
exit "$fail"
