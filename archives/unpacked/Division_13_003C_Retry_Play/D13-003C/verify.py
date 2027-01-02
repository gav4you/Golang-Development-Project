import json,sys,hashlib,itertools
from pathlib import Path
if not __debug__:raise RuntimeError('enable assertions')
modes=['module','packed','map']
faults=['clean','503','short','changed','gone','cancel']
want={*itertools.product(['/','/repo/'],modes,faults)}
expected=[hashlib.sha256(line).hexdigest() for line in Path('seed/native.txt').read_bytes().splitlines()]
def check(pair,control):
 rows=[];hits=0;seen=set()
 for file in [pair,control]:
  doc=json.load(open(file))
  assert doc['versions']['node']=='24.24.0' and doc['wait']==30000
  rows+=doc['rows']
 for r in rows:
  base,m,f=r['base'],r['mode'],r['fault']
  k=(base,m,f)
  assert k in want and k not in seen
  seen.add(k)
  assert r.pop('idleMs')>=30000
  h=r['hits'];hits+=len(h)
  phases=['open','open']
  if f=='cancel':
   assert r['cancelActive'] and r['taps'][0]['display'] is None
   phases+=['cancel']+(['first'] if m=='packed' else [])
  else:
   phases+=['first']
   if f in ('gone','503','short') or (f=='changed' and m!='module'):phases+=['second']
  assert [x['phase'] for x in h]==phases
  files=list(r['sizes'])
  assert h[0]['url']==base+'course/1/' and h[1]['url']==base+files[1]
  assert all(x['url']==base+files[2] for x in h[2:])
  assert sum(r['sizes'][name]['gz'] for name in files[:2])<=150000 and r['sizes'][files[1]]['gz']<=50000
  assert [x['status'] for x in h]==[200,200]+([404,404] if f=='gone' else [503,200] if f=='503' else [200]*(len(h)-2))
  for i,x in enumerate(h):
   file=files[min(i,2)]
   digest=hashlib.sha256((Path('sites')/m/'public'/file).read_bytes()).hexdigest()
   altered=i>=2 and (f=='gone' or (i==2 and f in ['503','short','changed']))
   assert (x['sha256']!=digest)==altered
   if not altered:assert x['gzip']==r['sizes'][file]['gz']
   if f=='cancel' and m=='packed' and i==2:assert x['written']==256
   else:assert x['written']==x['gzip']
  broken=m=='module' and f=='changed'
  seq=[0,1,2] if f in ['clean','cancel'] else [0,-1,-1] if broken or f=='gone' else [0,-1,1,2]
  assert [event['match'] for event in r['ui']]==seq,k
  for event in r['ui']:
   if event['match']!=-1:assert event['sha256']==expected[event['match']]
   elif broken:assert event['head'].startswith('Ready ')
   else:assert event['head']=='Unable to load. Retry Play.'
  for t in r['taps']:assert t.pop('ms')>=0
 assert seen==want and hits==132
 print(len(rows),'sessions,',hits,'GETs including faults. Known failures reproduced.')
 return rows
base=check('raw/run1.json','raw/map1.json')
assert base==check('raw/run2.json','raw/map2.json')
if len(sys.argv)>1:assert base==check(*sys.argv[1:])
print('Non-timing traces agree.')
