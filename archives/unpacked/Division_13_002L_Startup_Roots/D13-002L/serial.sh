#!/bin/sh
set -eu
mkdir "$1"
for j in 1 2 3 4; do
 for root in root repo; do
  base=/
  if test "$root" = repo;then base=/repo/;fi
  modes="original page"
  if test $((j % 2)) = 0;then modes="page original";fi
  for mode in $modes;do
   timeout 20 node route.mjs "$base" "$1/$mode-$root-$j.json" "$2/$mode" 0
  done
 done
done
