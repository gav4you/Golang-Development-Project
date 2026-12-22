#!/bin/sh
set -eu
cd "$(dirname "$0")"
gcc -O2 -Wall render.c -o render -l:libEGL.so.1 -l:libGLESv2.so.2 -lm
EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4 ./render 12 > frames.csv 2> renderer.txt
python3 summarize.py
