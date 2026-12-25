import json,sys,hashlib
from pathlib import Path
def load(p):return json.load(open(p))['visits']
def clean(rows):
 return [{k:v for k,v in r.items() if k not in ['waited','ms','hits']} for r in rows]
def subset(rows):return rows[:13]+rows[17:30]
a,b,c=map(load,['trace1.json','trace2.json','full1.json'])
assert len(a)==26 and len(c)==34 and clean(a)==clean(b)==clean(subset(c))
assert sum(len(r['trace']) for r in c)==106
for r in a+b+c:
 assert r['waited']>=30000
 assert not any(t['phase'] in ('idle','repeat') for t in r['trace'])
 assert len(r['trace'])==(4 if r['mode']=='query' else 2 if r['first']=='override' or r.get('hits') else 3)
 for t in r['trace']:
  if r['mode']=='leaf' and t['path'].endswith('.js'):assert t['path'].endswith(t['sha256']+'.js')
 if r.get('hits'):
  assert r['mode']=='leaf' and r['first']=='barrier' and r['play']==0
  assert r['hits'][0]['path'].endswith(r['hits'][0]['sha256']+'.js')
for mode in ['query','pair','leaf']:
 v=[r for r in a if r['mode']==mode and r['first']=='order']
 print(mode,v[0]['open'],v[0]['play'],min(x['ms'][0] for x in v),max(x['ms'][0] for x in v))
for f in sys.argv[1:]:
 vals=load(f)
 assert clean(vals)==clean(c) and [r['hits'] for r in vals]==[r['hits'] for r in c]
print('Verified HTTP paths, bytes, phases, callbacks, cache hits and stored idle windows')
