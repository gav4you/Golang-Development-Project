#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 -B cases.py "$tmp/variants"
diff -r variants "$tmp/variants"
python3 -B model.py "$tmp/variants" > "$tmp/results.json"
cmp results.json "$tmp/results.json"
mkdir "$tmp/replay"
python3 -B recheck.py "$tmp/replay" > "$tmp/replay/log.json"
diff -r replay "$tmp/replay"
echo 'Graph rows and archived compiler comparisons matched, including intentional differences'
node --experimental-vm-modules transfer.mjs "${1:-30000}" > "$tmp/run.json"
python3 -B audit.py "$tmp/run.json"
