#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 -B generate.py "$tmp/sites"
python3 -B map.py "$tmp/sites"
diff -ru sites "$tmp/sites"
timeout 100 node test.mjs "$tmp/pair.json" 30000 >"$tmp/pair.log" &
pid=$!
timeout 100 node test.mjs "$tmp/control.json" 30000 map >"$tmp/control.log"
wait "$pid"
python3 -B verify.py "$tmp/pair.json" "$tmp/control.json"
