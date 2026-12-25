#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum --quiet -c SHA256SUMS
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 generate.py "$d/tree" > "$d/sizes"
cmp "$d/sizes" raw/size.json
diff -r "$d/tree/release1" preview
diff -r "$d/tree/release2" upgrade
python3 audit.py > "$d/audit"
cmp "$d/audit" raw/audit.json
timeout 120 node --experimental-vm-modules trace.mjs "$d/tree" "$d/out.json" 30000 >"$d/lab.log" &
pid=$!
python3 -B export.py "$d/tree" "$d/public" 10000 1 > "$d/disk"
python3 audit.py "$d/public" 10000 1 >> "$d/disk"
cmp "$d/disk" raw/disk.txt
wait "$pid"
python3 verify.py "$d/out.json"
