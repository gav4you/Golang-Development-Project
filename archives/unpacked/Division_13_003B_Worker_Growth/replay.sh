#!/bin/sh
# Run from the unpacked kit. Use a fresh output path outside this tree.
set -eu
sha256sum --quiet -c SHA256SUMS
mkdir "${1:?fresh output directory required}"
out=$(cd "$1" && pwd)
python3 generate.py "$out/trees"
node worker-test.mjs
node --experimental-vm-modules trace.mjs "$out/trees" "$out/trace.json" 30000
node --experimental-vm-modules trace.mjs "$out/trees" "$out/full.json" 30000 full
python3 verify.py "$out/trace.json" "$out/full.json"
