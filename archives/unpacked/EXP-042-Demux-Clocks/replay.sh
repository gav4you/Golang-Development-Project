#!/bin/sh
set -eu
out=${1:?choose a new output directory outside exp042}
sha256sum -c --quiet SHA256SUMS
mkdir "$out"
python3 -B versions.py > "$out/versions.txt"
cat "$out/versions.txt"
node boxes.mjs > "$out/boxes.json"
cmp raw/boxes.json "$out/boxes.json"
node test.mjs > "$out/screen.txt"
cmp raw/screen.txt "$out/screen.txt"
python3 collect.py "$out/results"
python3 score.py "$out/results" "$out/boxes.json" > "$out/report.txt"
cat "$out/report.txt"
cmp raw/report.txt "$out/report.txt"
diff -qr results "$out/results"
python3 onset.py "$out/onset" > "$out/onset.txt"
diff -qr onset "$out/onset"
echo 'Reproduced the recorded demux observations, including disagreements.'
