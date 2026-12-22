import sys,json,hashlib,collections
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
expected=[sha(x) for x in Path('native.txt').read_bytes().splitlines()]
times=collections.defaultdict(list)
def verify(f,prefix,long=True):
 r=json.loads(Path(f).read_text())
 assert r['node']=='v24.24.0' and r.get('prefix',256)==prefix
 rows=r['visits']
 assert len(rows)==24 and len({(x['base'],x['mode'],x['test']) for x in rows})==24
 assert sum(len(x['hits']) for x in rows)==78
 for x in rows:
  mode,test,base=x['mode'],x['test'],x['base']
  assert not long or x['wait']>=30000
  assert base in ('/','/repo/')
  if test=='normal' and long:times[mode].append(x['firstMs'])
  hits=x['hits']
  for i,h in enumerate(hits):
   assert h['path'].startswith(base) and h['phase'] not in ('idle','repeat')
   body=bytearray((Path('site')/mode/h['path'][len(base):]).read_bytes())
   if h['damaged']:
    assert mode=='data' and test=='damaged' and i==2
    body[-3]^=1
   assert sha(body)==h['sha256'] and len(body)==h['decoded']
   short=mode=='data' and i==2 and test in ('leave','replace')
   assert h['sent']==(prefix if short else h['gzip'])
  assert [h['phase'] for h in hits[:3]]==['open','open','first']
  assert sum(h['sent'] for h in hits[:2])==dict(old=638,paint=875,token=866,data=1108)[mode]
  assert hits[2]['gzip']==(3747 if mode=='data' else 3882)
  obs=[u['hash'] for u in x['ui']]
  want=expected if test=='normal' else expected[:2]
  if test=='damaged':want=[expected[0],sha(b'Unable to load. Retry Play.'),expected[1]]
  if test in ('leave','replace'):
   if mode=='paint':want=[expected[0],expected[2]]
   if mode=='old':want=expected
  assert obs==want
  del x['firstMs'],x['wait']
 return rows
base=verify('run1.json',256)
for i in (2,3):assert verify('run%d.json'%i,256)==base
late=verify('late.json',3700)
if len(sys.argv)>1:
 assert verify(sys.argv[1],256,False)==base
 assert verify(sys.argv[2],3700,False)==late
for k,v in times.items():print(k,len(v),round(min(v),2),round(max(v),2))
print('Verified output hashes, gzip accounting, expected failures and both path prefixes')
