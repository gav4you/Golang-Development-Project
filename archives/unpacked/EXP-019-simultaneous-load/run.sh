#!/bin/sh
set -eu
cd "$(dirname "$0")"
out=${1:-replay}
mkdir "$out"
sha256sum -c clip.sha256
sh compile.sh
trap 'rm -f draw.node' EXIT
export EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4
trial=0
for order in 'isolated shared split' 'shared split isolated' 'split isolated shared'; do
 trial=$((trial+1))
 for mode in $order; do
  echo "$trial $mode"
  node load.mjs "$mode" > "$out/$trial-$mode.json" 2>"$out/$trial-$mode.log" || { cat "$out/$trial-$mode.log"; exit 1; }
 done
done
python3 score.py "$out"
