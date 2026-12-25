#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$PWD
sha256sum -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node --check browser.mjs
node plan.test.mjs > "$tmp/plan.json"
cmp plan.json "$tmp/plan.json"
gcc -std=c11 -Wall -Wextra -O2 probe.c -o "$tmp/probe" -l:libEGL.so.1 -l:libGLESv2.so.2
cd "$tmp"
python3 "$root/fixture.py"
for n in 1 2 3; do
 EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4 ./probe <positions.bin >observed.csv
 python3 "$root/verify.py" >results.json
 cmp "$root/results.json" results.json
 cmp "$root/observed.csv" observed.csv
done
echo 'All three GLES replays matched the archived results. WebGPU browser probe still requires execution.'
