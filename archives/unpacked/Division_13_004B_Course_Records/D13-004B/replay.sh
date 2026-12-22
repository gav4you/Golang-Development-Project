#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
d=${1:?new directory}
mkdir "$d"
python3 -B export.py lab "$d/lab"
python3 -B export.py "$d/p" 2 1 1 1797757200
python3 -B export.py "$d/u" 2 2 2 1797757210
diff -ru preview "$d/p"
diff -ru upgrade "$d/u"
python3 -B growth.py "$d/growth" > "$d/growth.txt"
cmp raw/growth.txt "$d/growth.txt"
python3 -B hold.py "$d/growth"
node hold.mjs "$d/growth" "$d/hold.json" &
pid=$!
node run.mjs "$d/lab" "$d/new.json"
wait "$pid"
python3 verify.py "$d/new.json" "$d/hold.json"
