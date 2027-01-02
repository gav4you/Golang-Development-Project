#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
mkdir "${1:?new directory required}"
d=$(cd "$1" && pwd)
python3 build.py "$d/site"
diff -ru site "$d/site"
node trace.mjs "$d/trace.json"
python3 verify.py raw/a.json raw/b.json "$d/trace.json"
