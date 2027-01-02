#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c --quiet SHA256SUMS
python3 verify.py
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
cp *.mjs *.py reference23.json "$temp"
cd "$temp"
node api.test.mjs > api.json
node extra.test.mjs > extra.json
node client.test.mjs > client.json
node response.mjs > response.json
for i in 1 2 3; do node trial.mjs > "trial$i.json"; done
python3 verify.py
cmp trial1.json trial2.json
cmp trial1.json trial3.json
