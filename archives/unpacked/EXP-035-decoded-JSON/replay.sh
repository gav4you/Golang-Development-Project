#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
timeout 15 node kit/api.test.mjs > "$tmp/original"
cmp kit/result.json "$tmp/original"
for i in 1 2 3; do
 timeout 55 node test.mjs > "$tmp/trial"
 cmp "raw/trial$i.json" "$tmp/trial"
 timeout 25 node churn.mjs > "$tmp/churn"
 cmp raw/churn.json "$tmp/churn"
done
echo 'Reproduced the kit, comparison and ownership traces including negative cases.'
