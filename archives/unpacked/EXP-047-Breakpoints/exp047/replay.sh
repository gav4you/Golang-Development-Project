#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
out=$(mktemp -d "${TMPDIR:-/tmp}/exp047.XXXXXXXX")
echo "Saved replay under $out"
python3 -B check.py raw/run >"$out/recorded.txt"
cmp raw/summary.txt "$out/recorded.txt"
timeout 100 node --experimental-vm-modules run.mjs "$out/run" >"$out/log.txt"
diff -ru raw/run "$out/run"
cmp raw/log.txt "$out/log.txt"
python3 -B check.py "$out/run" >"$out/summary.txt"
cmp raw/summary.txt "$out/summary.txt"
cat "$out/summary.txt"
