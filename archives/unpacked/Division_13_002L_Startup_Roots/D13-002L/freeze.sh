#!/bin/sh
# Run from the kit root. Copy into fresh private storage first.
set -eu
umask 077
src=${1:?input directory}
dst=${2:?new directory outside the input}
test -d "$src" && test ! -L "$src"
mkdir "$dst"
d=$(cd "$dst" && pwd)
cp -R -P "$src" "$d/tree"
test ! -L "$d/tree"
sh inventory.sh "$d/tree" "$d/files"
digest=$(sha256sum < "$d/files")
test "${digest%% *}" = "fd230113a5bb5d53f3088bd61f936f56805eaaf784b78a6463d3724c49b70520" || { echo "review required" >&2; exit 1; }
# Consumers use only the checked copy under the private directory.
printf '%s\n' "${digest%% *}" > "$d/accepted"
