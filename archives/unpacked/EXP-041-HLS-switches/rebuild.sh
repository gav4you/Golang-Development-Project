#!/bin/sh
set -eu
d=${1:?new directory required}
python3 build.py "$d"
python3 variants.py "$d"
python3 follow.py "$d"
python3 hold.py "$d"
diff -ru streams "$d"
