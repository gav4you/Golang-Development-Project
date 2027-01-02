#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
for f in *.sh;do sh -n "$f";done
mkdir "${1:?new output directory outside kit}"
d=$(cd "$1" && pwd)
sh freeze.sh app "$d/checked"
node plan.cjs "$d/plan"
diff -ru plan "$d/plan"
python3 -B mirror.py "$d/sites"
diff -ru preview "$d/sites"
diff -ru app/preview/public "$d/sites/original/public"
node --experimental-vm-modules --no-warnings effects.mjs >"$d/effects.json"
cmp raw/effects.json "$d/effects.json"
python3 -B extended.py >"$d/extended.jsonl"
cmp raw/extended.jsonl "$d/extended.jsonl"
python3 -B growth.py >"$d/growth.json"
cmp raw/growth.json "$d/growth.json"
for tag in first second;do sh network.sh "$d/$tag" "$d/sites" >"$d/$tag.log";done
sh serial.sh "$d/serial" "$d/sites" >"$d/serial.log"
python3 -B verify.py "$d"
