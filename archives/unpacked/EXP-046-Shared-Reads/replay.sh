#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
run=$(mktemp -d "${TMPDIR:-/tmp}/exp046.XXXXXXXX")
echo "Saved replay under $run"
node kit/api.test.mjs >"$run/kit.txt"
cmp raw/kit.txt "$run/kit.txt"
node schedules.mjs >"$run/schedules.json"
cmp raw/schedules.json "$run/schedules.json"
timeout 120 node lab.mjs 3 >"$run/network.jsonl"
python3 -B verify.py raw/network.jsonl "$run/network.jsonl"
