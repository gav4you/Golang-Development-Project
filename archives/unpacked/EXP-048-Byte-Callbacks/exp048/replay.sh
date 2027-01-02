#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
(cd seed/exp010 && sha256sum -c SHA256SUMS >/dev/null)
sh test.sh "${1:?choose a new output directory outside exp048}"
for file in raw/*.json; do cmp "$file" "$1/${file##*/}"; done
echo 'All four saved reports reproduced.'
