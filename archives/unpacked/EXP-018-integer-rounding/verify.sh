#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
for file in casts sweep; do
 gcc -O2 -std=c11 -Wall -Wextra -fno-fast-math "$file.c" -lm -o "$d/$file"
done
for n in 1 2 3; do
 python3 run.py "$d/casts" "$d/vectors.csv" > "$d/result"
 cmp results.json "$d/result"
 cmp vectors.csv "$d/vectors.csv"
 "$d/sweep" > "$d/sweep.csv"
 cmp sweep.csv "$d/sweep.csv"
done
python3 expected.py > "$d/manifest.json"
cmp qualification/manifest.json "$d/manifest.json"
echo 'All three runs matched. The separate Go fixture has not been executed by this script.'
