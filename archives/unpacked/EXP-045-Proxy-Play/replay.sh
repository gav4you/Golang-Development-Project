#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
python3 -B check.py
out=$(mktemp -d "${TMPDIR:-/tmp}/exp045.XXXXXXXX")
echo "Fresh traces saved under $out"
timeout 90 node trial.mjs 5 > "$out/fresh.jsonl"
python3 -B check.py "$out/fresh.jsonl"
