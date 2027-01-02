#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 pack.py "$tmp/replay"
python3 verify.py "$tmp/replay" > "$tmp/report.json"
cmp report.json "$tmp/report.json"
diff -qr evidence "$tmp/replay"
echo "Fixtures and report reproduced."
