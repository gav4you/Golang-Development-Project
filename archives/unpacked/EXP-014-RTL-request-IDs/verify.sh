#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
node collect.mjs > "$dir/ids.json"
cmp "$dir/ids.json" ids.json
/usr/bin/python3 -B measure.py "$dir/ids.json" > "$dir/results.json"
/usr/bin/python3 -B outside.py > "$dir/outside.json"
cmp "$dir/results.json" results.json
cmp "$dir/outside.json" outside.json
/usr/bin/python3 - <<'PY'
import json
v=json.load(open('ids.json'))['fields']
assert [x['id'] for x in v]==json.loads(open('corpus.js').read().split('=',1)[1].strip().strip(';'))
d=json.load(open('results.json'))
for k,z in d['summary'].items():
 assert not z['disagree']
 if not k.endswith('plain'): assert not any(z.values())
for row in json.load(open('outside.json')):
 assert row['icu']==row['pango']
 if row['arm']=='isolate': assert row['icu']==row['reference']
print('Archived results reproduced. Browser and assistive technology checks remain open.')
PY
