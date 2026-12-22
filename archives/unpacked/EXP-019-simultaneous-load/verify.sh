#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp raw/*.json raw/*.log "$tmp/"
python3 score.py "$tmp"
cmp raw/summary.csv "$tmp/summary.csv"
node audit.mjs "$tmp" > "$tmp/audit.json"
cmp audit.json "$tmp/audit.json"
echo 'All nine archived traces rescored. This does not rerun the workload.'
