#!/bin/sh
set -eu
export PYTHONDONTWRITEBYTECODE=1
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
sha256sum -c --quiet SHA256SUMS
python3 graph.py >"$d/graphs.json"
cmp "$d/graphs.json" audit/graphs.json
python3 stage.py >"$d/static.txt"
cmp "$d/static.txt" audit/static.txt
python3 check.py evidence/build evidence >"$d/oldcheck.txt"
cmp "$d/oldcheck.txt" audit/oldcheck.txt
python3 audit.py >"$d/out.json"
cmp "$d/out.json" audit/out.json
echo 'Graph, static staging, archived network checks and JS parity replay agree.'
