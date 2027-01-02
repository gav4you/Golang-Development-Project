#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c --quiet SHA256SUMS
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for trial in 1 2 3; do
 python3 check.py > "$work/run$trial.txt"
 cmp result.txt "$work/run$trial.txt"
 echo "Trial $trial matched"
done
