import sys,json,gzip,hashlib
from pathlib import Path
d,e=map(Path,sys.argv[1:])
def read(f):return json.loads(f.read_text())
for c in ('order','override'):
 base=d/c
 for mod,log in [('', 'repeat'),('ordered','full'),('effects','effects')]:
  src=d/mod/c
  native=(base/'native.txt').read_text().splitlines()
  for name in ['native.txt','native21.txt','native27.txt']:assert (src/name).read_text().splitlines()==native
  assert read(src/'auto/report.json')['split']==(c=='order' and mod!='ordered')
  for name in read(base/'auto/report.json')['assets']:
   assert (base/'auto'/name).read_bytes()==(d/'effects'/c/'auto'/name).read_bytes()
  for t in ['goesm','gopherjs']:
   v=read(e/log/(c+'-'+t+'.json'))
   raw=(src/('gopher.js' if t=='gopherjs' else 'esm/div13.js')).read_bytes()
   assert v['sha256']==hashlib.sha256(raw).hexdigest()
   assert not v['errors'] and v['urls']==['http://localhost/','http://localhost/out.js']
   obs=[m.rstrip('\n') for k,m in v['messages'] if k=='log']
   assert v['match']==bool(mod)
   expected=native if mod else read(e/'replay'/(c+'-dfs-root.json'))['values']
   assert expected==obs
   print(c,log,t,'native match',v['match'],obs[0],len(raw))
rows=[read(f) for f in (e/'replay').glob('*-*.json')]
assert len(rows)==20
for r in sorted(rows,key=lambda r:r['label']):
 assert all(r['checks'].values())
 assert r['idleSeconds']>=30 and not r['body']['idle'] and not r['body']['tap2']
 assert r['parity']==(r['values']==r['native'])
 assert len(r['network'])==len([a for a in r['cdp'] if a['event']=='loadingFinished'])
 print(r['label'],r['parity'],len(r['network']),r['body'],round(r['tapMs'][0],2))
print('requests',sum(len(r['network']) for r in rows))
