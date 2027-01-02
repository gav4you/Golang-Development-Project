#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
mkdir "${1:?new external results directory}"
d=$(cd "$1" && pwd)
sh -n build.sh
(cd prev && sh freeze.sh app "$d/private")
python3 -B emit.py "$d/preview"
diff -ru preview "$d/preview"
node --experimental-vm-modules trial.mjs 30000 >"$d/network.jsonl" &
pid=$!
python3 -B growth.py >"$d/growth.json"
cmp raw/growth.json "$d/growth.json"
wait "$pid"
python3 -B check.py "$d/network.jsonl"
