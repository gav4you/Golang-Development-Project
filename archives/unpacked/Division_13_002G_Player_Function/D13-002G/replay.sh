#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 compare.py "$d/compilers"
diff -r raw/compilers "$d/compilers"
python3 generate.py "$d/sites"
diff -r sites "$d/sites"
node native-esm.mjs "$d/sites" > "$d/esm.json"
cmp raw/esm.json "$d/esm.json"
node codecs.mjs > "$d/codecs.json"
cmp raw/codecs.json "$d/codecs.json"
timeout 60 node --experimental-vm-modules trace.mjs "$d/sites" "$d/trace.json" 30000
python3 verify.py "$d/trace.json"
