#!/bin/sh
set -eu
root=$(pwd)
mkdir "${1:?new output directory}"
out=$(cd "$1" && pwd)
cd "$out"
python3 "$root/fixture.py"
export EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4
for k in first last es;do
 mkdir "$k"
 case "$k" in
 first) opts='-DDESKTOP -DFIRST -l:libGL.so.1';;
 last) opts='-DDESKTOP -l:libGL.so.1';;
 es) opts='-l:libGLESv2.so.2';;
 esac
 gcc -std=c11 -Wall -Wextra -O2 "$root/pick.c" -o "$k/pick" -l:libEGL.so.1 $opts
 (cd "$k" && ./pick < ../positions.bin 2>env.txt) || { cat "$k/env.txt"; exit 1; }
 cat "$k/env.txt"
done
