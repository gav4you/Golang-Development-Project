#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum --quiet -c SHA256SUMS
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
sh run.sh "$out/data"
python3 check.py "$out/data" > "$out/results.json"
cmp results.json "$out/results.json"
echo 'All three configurations reproduced, including negative controls.'
