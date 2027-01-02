#!/bin/sh
set -eu
cd "$(dirname "$0")"
for factor in 1 4; do
 gcc -O2 -Wall -Wextra -DFACTOR=$factor lod.c -o lod -l:libEGL.so.1 -l:libGLESv2.so.2 -lm
 for pass in 1 2 3; do
  EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4 ./lod > frames-$factor-$pass.csv 2> driver.txt
 done
done
rm -f lod
