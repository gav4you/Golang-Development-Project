#!/bin/sh
# Optional replay from a lab source tree with earlier kits extracted into sibling directories.
set -eu
cd "$(dirname "$0")"
node ../../exp007/probe.mjs > model.json
cmp model.json ../../exp007/results.json
ffmpeg -v error -threads 3 -i ../../lab/synthetic-8k30.mp4 -f framemd5 - > video.md5
diff -u ../../lab/frames.md5 video.md5
sha256sum ../../lab/synthetic-8k30.mp4 ../../exp007/probe.mjs ../../exp008/frames.csv > inputs.sha256
python3 ../../lab/scene.py > scene.json
cmp scene.json ../../lab/scene.json
