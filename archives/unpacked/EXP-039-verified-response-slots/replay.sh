#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum --quiet -c SHA256SUMS
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
node kit/api.test.mjs > "$t/kit.json"
cmp "$t/kit.json" raw/kit.json
timeout 55 node test.mjs > "$t/main.json"
timeout 20 node churn.mjs > "$t/churn.json"
python3 check.py "$t/main.json" "$t/churn.json"
