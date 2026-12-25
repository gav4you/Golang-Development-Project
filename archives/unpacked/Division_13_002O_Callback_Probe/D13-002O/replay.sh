#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
mkdir "${1:?new output directory outside kit}"
d=$(cd "$1" && pwd)
for f in *.sh overlay/*.sh; do sh -n "$f"; done
sh prepare.sh "$d/work"
(cd "$d/work" && sh snapshot.sh "$d" && python3 -B profiles.py "$d/preview" > "$d/profiles.json")
diff -ru preview "$d/preview"
cmp raw/profiles.json "$d/profiles.json"
node --experimental-vm-modules network.mjs >"$d/network.jsonl" &
net=$!
node --experimental-vm-modules controls.mjs >"$d/controls.jsonl"
cmp raw/controls.jsonl "$d/controls.jsonl"
node --experimental-vm-modules probe.mjs "$d/traces"
diff -ru raw/traces "$d/traces"
python3 -B compare.py "$d/traces" "$d/js-observed"
diff -ru raw/js-observed "$d/js-observed"
(cd "$d/work" && python3 -B growth.py > "$d/growth.jsonl")
cmp raw/growth.jsonl "$d/growth.jsonl"
wait "$net"
node --experimental-vm-modules network.mjs 0 serial >"$d/serial.jsonl"
python3 -B check.py "$d"
(cd n && python3 -B check.py ../raw/baseline)
