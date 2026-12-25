#!/bin/sh
set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp *.py injections.json first-control.mp4 "$tmp"
cp -R clips splice "$tmp"
(
 cd "$tmp"
 python3 -B measure.py > measure.log
 python3 -B - <<'PY'
import json
from pathlib import Path
from measure import baseline,tones,cells,compare
results=[]
for p in sorted(Path('splice').glob('*.mp4')):
 r=baseline.detect(p)
 r['visual_ids'],r['luma']=cells(p,r['visual_ms'])
 r['audio_ids'],r['tone_energy']=tones(p,r['audio_ms'])
 compare(r)
 results.append(r)
results.sort(key=lambda r:['123.mp4','113.mp4','321.mp4'].index(r['file']))
Path('spliced.json').write_text(json.dumps(results,indent=2)+'\n')
PY
 python3 -B verify.py
)
for n in measure.log measured.json spliced.json; do cmp "$n" "$tmp/$n"; done
echo 'Byte-identical decoded reports'
