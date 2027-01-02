#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 -B generate.py "$tmp/inner"
node lab.mjs "$tmp/inner" "$tmp/results" > "$tmp/summary.txt"
python3 -B audit.py "$tmp/results" > "$tmp/selection.json"
diff -r results "$tmp/results"
cmp selection.json "$tmp/selection.json"
cmp summary.txt "$tmp/summary.txt"
echo 'Matched maps, input identities, raw and mapped frames, lookup comparisons and selection matrix'
