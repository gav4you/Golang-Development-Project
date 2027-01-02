set -eu
cd "$(dirname "$0")"
out=${1:-new}
mkdir "$out"
sha256sum -c clip.sha256
python3 fixture.py
sh compile.sh
trap 'rm -f draw.node positions.bin' EXIT
export EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4
i=0
for order in 'list row proc' 'row proc list' 'proc list row'; do
 i=$((i+1))
 for LAYOUT in $order; do
  export LAYOUT
  echo "$i $LAYOUT"
  node load.mjs split >"$out/$i-$LAYOUT.json" 2>"$out/$i-$LAYOUT.log" || { cat "$out/$i-$LAYOUT.log";exit 1; }
 done
done
python3 score.py "$out"
python3 analyze.py "$out"
