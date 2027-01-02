#!/bin/sh
set -eu
gcc -O2 -Wall -Wextra -fPIC -shared render.c -o draw.node -l:libEGL.so.1 -l:libGLESv2.so.2 -lm
