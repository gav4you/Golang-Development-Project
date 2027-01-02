#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
cp measure.py verify.py injections.json "$scratch"
ln -s "$PWD/clips" "$scratch/clips"
(cd "$scratch" && python3 measure.py && python3 verify.py > scores.json)
cmp "$scratch/measured.json" measured.json
cmp "$scratch/scores.json" scores.json
echo 'Measured results and scores reproduced'
