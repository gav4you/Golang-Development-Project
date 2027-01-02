#!/bin/sh
set -eu
out=${1:?supply a new directory outside exp043}
export OPENBLAS_NUM_THREADS=1
sha256sum --quiet -c SHA256SUMS
mkdir "$out"
python3 -B build.py "$out/inputs"
diff -qr inputs "$out/inputs"
python3 -B probe.py "$out/inputs" "$out/final" >"$out/final.log"
diff -qr final "$out/final"
python3 -B markers.py "$out/markers" >"$out/markers.log"
diff -qr markers "$out/markers"
python3 -B control.py "$out/markers" "$out/control" >"$out/control.log"
diff -qr control "$out/control"
python3 -B score.py "$out" >"$out/summary.txt"
cmp summary.txt "$out/summary.txt"
cat "$out/summary.txt"
