#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
node api.test.mjs > "$d/ref"
node extra.test.mjs > "$d/extra"
node run.mjs > "$d/trial"
node client.test.mjs > "$d/client"
cmp reference.json "$d/ref"
cmp extra.json "$d/extra"
for i in 1 2 3; do
 cmp "trial$i.json" "$d/trial"
 cmp "client$i.json" "$d/client"
done
echo 'Existing transport controls and both experiments reproduced.'
