#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node --no-experimental-webstorage lab.mjs "$tmp"
node --no-experimental-webstorage --preserve-symlinks lab.mjs "$tmp"
node tags.mjs "$tmp"
python3 check.py "$tmp"
diff -r raw "$tmp"
echo 'Matched outputs and generated JS, including expected negative results'
