#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 generate.py "$tmp/site"
diff -r site "$tmp/site"
for cutoff in 256 3700; do
 node --experimental-vm-modules run.mjs "${1:-30000}" "$cutoff" > "$tmp/$cutoff.json"
done
python3 verify.py "$tmp/256.json" "$tmp/3700.json"
