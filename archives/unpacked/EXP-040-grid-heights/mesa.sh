#!/bin/sh
set -eu
d=$1
export EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4
gcc -std=c11 -Wall -Wextra -O2 compute.c -o "$d/test" -l:libEGL.so.1 -l:libGLESv2.so.2
i=0
for k in xyz f32 half fixed tile16 tile32;do
 "$d/test" "$i" < "$d/$k" > "$d/$k.out"
 i=$((i+1))
done
python3 score.py "$d"
