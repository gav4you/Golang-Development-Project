#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 fixtures.py "$d/cases"
diff -r cases "$d/cases"
node --experimental-vm-modules lab.mjs "$d/cases" "$d/sites"
diff -r sites "$d/sites"
node --experimental-vm-modules lab.mjs "$d/cases" "$d/copied" copy
for k in sites copied;do
 timeout 55 node --experimental-vm-modules trace.mjs "$d/$k" "$d/$k.json" > "$d/$k.log"
done
python3 verify.py "$d/sites.json" "$d/copied.json"
