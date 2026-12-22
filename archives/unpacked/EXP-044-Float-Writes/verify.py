import json,sys
from pathlib import Path as P
if not __debug__:raise RuntimeError()
r=json.loads((P(sys.argv[1])/'results.json').read_text())
assert len(r)==4
base=r['v8-bridge.js']
for name,e in r.items():
 assert e['bounds']['mixed'] and e['bounds']['blocked']>=17
 assert e['example']['snapshot']==e['example']['compact']==[1,2,3,4]
 assert all(e['example'][k]!=[1,2,3,4] for k in ['forward','backward'])
 for k in e:
  if k!='bounds':assert e[k]==base[k],(name,k)
 for key in ['oldS','oldU','newS','newU']:
  a=e[key]
  assert not(a['direct'] or a['via'] or a['goesmVia'])
  assert a['goesm']==a['directOnVia']==a['wordControl']>0
 for key in ['layoutsS','layoutsU']:
  a=e[key]
  assert a['layouts']==11686 and a['both']>0 and not(a['copy'] or a['pivot'] or a['guards'])
 for key in ['gridS','gridU']:
  assert len(e[key])==2
  for a in e[key]:assert a['n']==1050625 and a['wrong']==a['guards']==0
for prefix in ['old','new']:
 print(prefix,{k:sum(base[prefix+s][k] for s in 'SU')for k in ('n','goesm','goesmVia','direct','via','directOnVia','drop')})
print('overlap',{k:sum(base['layouts'+s][k]for s in 'SU')for k in base['layoutsS'] if k!='first'})
print('aligned example',base['example'])
print('grid per sign',base['gridU'])
