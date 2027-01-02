#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 test.py "$tmp/results"
diff -r evidence "$tmp/results"
echo "Matched all reports and sidecars including expected losses"
