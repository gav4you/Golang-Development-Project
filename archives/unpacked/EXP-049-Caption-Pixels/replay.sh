#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
d=${1:?new directory outside kit}
python3 -B run.py "$d"
diff -ru evidence "$d"
python3 -B compare.py "$d" | cmp - crops.json
echo 'Reproduced renderer observations and negative controls.'
