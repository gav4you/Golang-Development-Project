#!/bin/sh
# Linux, flat trusted fixture paths. Null separators avoid filename folding.
set -eu
export LC_ALL=C
cd "$1"
find . ! -type f ! -type d -print0 > "$2.special"
test ! -s "$2.special" || { echo 'links or special files' >&2; exit 1; }
find . -type f -print0 > "$2.list"
sort -z "$2.list" > "$2.sorted"
xargs -0 -r sha256sum --zero -- < "$2.sorted" > "$2"
