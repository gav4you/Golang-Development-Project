#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c --quiet SHA256SUMS
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for dir in raw reverse; do
 mkdir "$work/$dir"
 cp "$dir"/*.json "$dir"/*.log "$work/$dir"
 python3 analyze.py "$work/$dir" >/dev/null
 cmp "$dir/summary.csv" "$work/$dir/summary.csv"
done
python3 review.py >"$work/check"
cmp findings.txt "$work/check"
echo 'Saved traces verified'
