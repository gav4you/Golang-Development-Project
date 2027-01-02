#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
d=${1:?provide new directory}
mkdir "$d"
python3 make.py "$d" > "$d/inputs.txt"
node node.cjs "$d" > "$d/v8.json"
python3 -B jsc.py "$d" > "$d/jsc.json"
for k in half fixed f32;do cmp "$d/want.$k" "$d/$k";done
node tile.cjs "$d" > "$d/tile.log"
node update.cjs "$d" > "$d/update.json"
python3 -B tile_jsc.py "$d" > "$d/tile_jsc.log"
sh mesa.sh "$d" > "$d/score2.json" 2>"$d/mesa2.log"
for k in inputs.txt v8.json jsc.json tile.log update.json tile_jsc.log score2.json;do cmp "$d/$k" "raw/$k";done
echo Reproduced
