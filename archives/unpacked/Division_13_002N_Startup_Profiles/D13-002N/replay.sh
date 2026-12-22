#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
mkdir "${1:?new external directory}"
d=$(cd "$1" && pwd)
for i in capture.sh snapshot.sh build.sh;do sh -n "$i";done
sh snapshot.sh "$d"
python3 -B profiles.py "$d/preview" >"$d/profiles.json"
cmp raw/profiles.json "$d/profiles.json"
diff -ru preview "$d/preview"
node --experimental-vm-modules network.mjs >"$d/network.jsonl" &
pid=$!
python3 -B compare.py "$d/compilers"
diff -ru raw/compilers "$d/compilers"
node --experimental-vm-modules callbacks.mjs >"$d/callbacks.json"
cmp raw/callbacks.json "$d/callbacks.json"
python3 -B growth.py >"$d/growth.jsonl"
cmp raw/growth.jsonl "$d/growth.jsonl"
wait "$pid"
node --experimental-vm-modules network.mjs 0 serial >"$d/serial.jsonl"
python3 -B check.py "$d"
