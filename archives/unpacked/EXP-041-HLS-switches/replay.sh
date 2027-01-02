#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
d=${1:?new directory required}
mkdir "$d"
node parse.mjs streams > "$d/boxes.json"
cmp raw/boxes.json "$d/boxes.json"
python3 decode.py streams "$d/observations" > "$d/decode.log"
diff -ru observations "$d/observations"
python3 score.py "$d/observations" "$d/boxes.json" > "$d/report.json"
cmp raw/report.json "$d/report.json"
python3 cache.py > "$d/cache.json"
cmp raw/cache.json "$d/cache.json"
echo 'Reproduced all box, ID, presentation, switch and cache reports.'
