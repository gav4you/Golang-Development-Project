#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
d=${1:?new directory}
mkdir "$d"
python3 export.py "$d/site"
diff -ru site "$d/site"
python3 predict.py > "$d/prediction"
cmp raw/expected.txt "$d/prediction"
node run.mjs "$d/trace.json"
python3 verify.py raw/a.json raw/b.json "$d/trace.json"
