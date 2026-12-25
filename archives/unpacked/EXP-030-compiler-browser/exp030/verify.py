import json,sys
from pathlib import Path
base=Path(sys.argv[1])
tools=['native','wasm','goesm','goscript','gopherjs']
cases=json.loads(Path('compiler_qualification_v0.1/manifest.json').read_text())
assert len(cases)==22
def get(folder,t,n):
 r=json.loads((base/folder/(t+'-'+n+'.json')).read_text())
 assert r['name']==n and r['tool']==t
 return r
for t in tools:
 js=t not in ['native','wasm']
 for case in cases:
  r=get('raw',t,case['id'])
  if t=='gopherjs' and case['profile']=='modern':
   assert r['status']=='build failed' and 'requires go >= 1.22' in r['commands'][0]['err']
  else:
   assert r['status']=='match' and r['observed']==case['expected'],(t,r)
 l=get('raw',t,'legacy')
 assert not l['errors'] and l['observed']=='QUAL:modern_loop_binding:'+('012' if t=='goscript' else '333')
 f=get('raw',t,'f32_narrow')
 assert not f['errors']
 a=f['observed'].split(':')[-1].split(',')
 b=f['want'].split(':')[-1].split(',')
 assert len(a)==len(b)==8 and sum(x!=y for x,y in zip(a,b))==(5 if js else 0)
 assert all(x.split('/')[1]==y.split('/')[1] for x,y in zip(a,b))
 w=get('wide',t,'sweep')
 assert not w['errors'] and w['observed']=='QUAL:sweep:22340,456,'+('456' if js else '0')+',0,0'
 print(t,'reproduced',l['observed'],w['observed'])
 assert not get('hold',t,'hold')['errors']
