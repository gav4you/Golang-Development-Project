#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=${1:?new directory}
python3 -B generate.py "$d"
for file in "$d"/*.js; do node --check "$file"; done
node v8.cjs "$d"
python3 -B jsc.py "$d"
node workers.mjs "$d"
node smoke.cjs "$d"
python3 -B check.py "$d"
