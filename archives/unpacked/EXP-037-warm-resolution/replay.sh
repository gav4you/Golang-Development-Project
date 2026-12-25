#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 -B test.py "$tmp/replay"
diff -ru raw "$tmp/replay"
echo 'Reproduced all graphs, transitions, chain, holdouts and JS.'
