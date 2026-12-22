import sys,json,hashlib
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
d=Path(sys.argv[1] if len(sys.argv)>1 else 'raw/run')
assert json.loads((d/'versions.json').read_text())['node']=='v24.24.0'
def fetch(name,mode):
 j=json.loads((d/(name+'-'+mode+'.json')).read_text())
 assert j['name']==name and j['policy']==mode
 R=j['records'];index=R.pop(0) if R[0].get('index') else None
 if index:
  assert index['enumerated']==index['independent'] and index['sha']==index['check']
  assert sum(p[1] for p in index['pages'])==index['enumerated']
  assert index['initial']==min(1000,index['enumerated'])
 rec={r['id']:r for r in R}
 assert len(rec)==len(R) and all(not any(k in r for k in ('error','rejected'))for r in R)
 for h in j['pauses']:
  assert 'failure' not in h and len(h['ids'])==1 and h['at']==rec[h['ids'][0]]['actual']
 return index,rec,j['pauses'],j['sha']
def expectations(seq):
 state='base';handler='fallback2';rows=[]
 def effect(key,value):
  nonlocal state,handler
  pre=(state,handler)
  if key.endswith('.state'):state+='|'+value
  else:handler=value
  rows.append((key,pre,(state,handler)))
 effect('$init1.state','shared')
 for x in seq:
  effect('Install'+x+'.state','set'+x)
  effect('Install'+x+'.handler',dict(M='middle',P='player',Z='zeta')[x])
 for i in range(2):
  effect('CountPlay.state','play');effect('zeta.state','Z')
 return rows
total=sites=0
for k,seq in [('order','MZ'),('override','MPZ')]:
 expected=expectations(seq)
 for layout in ['original','compact']:
  n=k+'-'+layout;hashes=set()
  for mode in ['range','token','line']:
   idx,rec,hits,sha=fetch(n,mode);hashes.add(sha)
   if layout=='original':assert sha==hashlib.sha256(Path('seed',k,'div13.js').read_bytes()).hexdigest()
   assert all(r['broad']==0 and r['all']==1000 for r in rec.values())
   if mode=='range':
    assert idx['matchingTargets']==len(rec) and all(r['actual']==r['lo']==r['requested'] for r in rec.values())
    assert all(len(r['points'])==1 for r in rec.values())
    for r in rec.values():
     p,y,x=r['go'];assert Path('seed',k,'src',p).read_text().splitlines()[y][x:].startswith(r['id'].split('.')[1]+' ')
    print(n,'initial',idx['initial'],'paged',idx['enumerated'],'lost by next-line jump',idx['lostOnFirstLineJump'],'sites',len(rec),'hits',len(hits))
    total+=len(hits);sites+=len(rec)
   if layout=='compact' and mode=='line':
    assert len(hits)==1 and hits[0]['fn']=='' and sum('duplicate'in r for r in rec.values())==len(rec)-1
    continue
   assert len(hits)==len(expected)
   for h,(key,pre,post) in zip(hits,expected):
    assert h['ids']==[key] and h['fn']==rec[key]['fn']
    actual=(h['state'],h['handler.name'])
    assert actual==(post if mode=='token' else pre)
    assert (rec[key]['lo']<=h['at']<rec[key]['hi'])==(mode!='token')
  assert len(hashes)==1
assert (total,sites)==(40,32)
print('GoESM: 40/40 RHS pauses late, 40/40 span pauses before the expected effect')
for k in ['sync-A','async-A']:
 for mode in ['range','token']:
  idx,rec,hits,sha=fetch(k,mode)
  assert sha==hashlib.sha256(Path('seed',k,'app.mjs').read_bytes()).hexdigest()
  assert len(rec)==len(hits)==112 and {h['ids'][0]for h in hits}==set(rec)
  for h in hits:
   r=rec[h['ids'][0]]
   assert (h['at']==r['lo'])==(mode=='range')
   if mode=='range':
    assert h['mapped']==r['go']
    p,y,x=r['go'];line=Path('seed',k,p).read_text().splitlines()[y]
    assert line.encode('utf-16-le')[2*x:].decode('utf-16-le').startswith('fmt.Print')
   else:assert h['at']>=r['hi']
  print(k,mode,'inside',sum(h['at']==rec[h['ids'][0]]['lo']for h in hits),'unmapped at pause',sum(h['mapped'] is None for h in hits))
for n in [998,999,1000,1001,2003]:
 idx,rec,hits,_=fetch('limit'+str(n),'scan')
 assert idx['enumerated']==n+1 and [len(r['points']) for r in rec.values()]==[2,0,1]
 assert len(hits)==1 and hits[0]['ids']==['one'] and hits[0]['at']==rec['one']['lo']
 assert all(rec[i]['requested'] is None for i in ('multiple','empty'))
print('5 boundary controls at 999, 1000, 1001, 1002 and 2004 locations. All 10 empty or ambiguous probes refused.')
