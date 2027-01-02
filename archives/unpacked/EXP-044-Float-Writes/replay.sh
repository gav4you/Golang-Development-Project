#!/bin/sh
set -eu
out=${1:?new directory outside exp044 required}
sha256sum --quiet -c SHA256SUMS
node -p 'process.version+" V8 "+process.versions.v8'
python3 -B generate.py "$out"
node strip.cjs "$out/short.js"
cmp short.js "$out/short.js"
(cd "$out" && sha256sum -c -) <raw/data.sha256
sh native.sh "$out" > "$out/gcc.txt"
cmp raw/gcc.txt "$out/gcc.txt"
python3 -B run.py "$out" > "$out/engines.log"
python3 -B verify.py "$out" > "$out/summary.txt"
cmp raw/summary.txt "$out/summary.txt"
cmp raw/results.json "$out/results.json"
cat "$out/summary.txt"
