#!/bin/sh
set -eu
out=${1:?fresh external directory}
sha256sum -c --quiet SHA256SUMS
mkdir "$out"
for f in *.sh;do sh -n "$f"; done
python3 -B matrix.py "$out/matrix"
diff -r raw/matrix "$out/matrix"
python3 -B guard.py "$out/guard.json"
cmp raw/guard.json "$out/guard.json"
for tag in c d;do timeout 100 sh network.sh "$out/$tag";done
python3 -B verify.py "$out"
