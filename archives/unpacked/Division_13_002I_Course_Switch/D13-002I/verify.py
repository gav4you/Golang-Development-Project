import json,sys,itertools
from pathlib import Path
if not __debug__: raise RuntimeError("run without -O")
def check(path):
 data=json.loads(Path(path).read_bytes())
 rows=data["rows"]
 assert len(rows)==24 and {(x['base'],x['mode'],x['scenario'])for x in rows}==set(itertools.product(['/','/repo/'],['same','query','mount','rebind'],['reuse','replace','late']))
 for r in rows:
  mode=r['mode'];late=r['scenario']=='late'
  assert r.pop('idleMs')>=r['delay']>=30000
  assert r['namespaces']==(4 if mode=='query' else 1)
  assert r['listeners']=={'same':1,'query':4,'mount':0,'rebind':0}[mode]
  assert r['staleWrites']==int(late and mode in ('query','same'))
  assert r['staleCallback']==(0 if mode in ('mount','rebind') else None)
  req=r['requests']
  assert len(req)==dict(query=12,same=6,rebind=9,mount=9)[mode]
  assert all(z['status']==200 and z['selected'] and z['phase'] in ('open','play','held') for z in req)
  assert [(p['c'],p['v'])for p in r['pages']]==[(1,1),(2,1),(1,2),(1,1)]
  for i,p in enumerate(r['pages'],1):
   assert p['listeners']==p['namespaces']==(i if mode=='query' else 1)
   correct=mode in ('mount','query') or i==1 or (mode=='rebind' and late and i==2)
   assert p['results']==[int(correct)]*(1 if late and i==1 else 3)
   if late and i==2:assert p['afterRelease']==int(mode in ('mount','rebind'))
   if mode=='mount':
    events=[e for e in r['events'] if e['n']==i]
    assert [e['match'] for e in events]==list(range(len(p['results'])))
    assert p['observed']==[e['hash'] for e in events]
    paths=[q['path'] for q in req if q['n']==i]
    assert paths[0]==r['base']+'course/'+str(p['c'])+'/'
    assert len(paths)==(3 if i==1 else 2) and paths[-1].endswith('.bin')
    assert all(t>0 for t in p['ms'])
   p.pop('ms')
  if mode=='mount':
   assert sum(z['gzip']for z in req[:2])<=150000 and req[1]['gzip']<=50000
 return rows
reference=check(sys.argv[1])
for file in sys.argv[2:]:
 assert reference==check(file),'non-timing mismatch'
rows=sum([json.loads(Path(p).read_bytes())['rows'] for p in sys.argv[1:]],[])
print('sessions',len(rows),'GETs',sum(len(r['requests'])for r in rows))
for mode in ['same','query','rebind','mount']:
 a=[r for r in rows if r['mode']==mode]
 times=[p['ms'][0] for r in a for p in r['pages'] if p['ms'] and p['ms'][0]!=None]
 print(mode,'pages',4*len(a),'missed open',sum(p['results'][0]==0 for r in a for p in r['pages']),'late writes',sum(r['staleWrites']for r in a),'responses in B gzip',sorted(set(sum(q['gzip']for q in r['requests'])for r in a)),'first tap samples',len(times),'range ms',round(min(times),2),round(max(times),2))
