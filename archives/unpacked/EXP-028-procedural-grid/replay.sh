#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$PWD
sha256sum -c --quiet SHA256SUMS
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
gcc -std=c11 -Wall -Wextra -O2 probe.c -o "$work/probe" -l:libEGL.so.1 -l:libGLESv2.so.2
cd "$work"
python3 "$root/fixture.py"
for trial in 1 2 3; do
 EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4 ./probe <positions.bin 2>env.txt
 python3 "$root/verify.py" >results.json
 cmp results.json "$root/results.json"
 cmp env.txt "$root/env.txt"
 echo "Trial $trial matched"
done
