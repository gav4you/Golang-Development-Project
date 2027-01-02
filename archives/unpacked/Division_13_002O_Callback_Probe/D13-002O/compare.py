import json,sys
from pathlib import Path as P
if not __debug__: raise RuntimeError("enable assertions")
src,out=map(P,sys.argv[1:])
out.mkdir()
for fixture in ['order','override']:
 base=P('n/archive',fixture,'native.txt').read_bytes()
 for arm in ['div13','gopher','exact','shared']:
  t=json.loads((src/(fixture+'-'+arm+'.json')).read_bytes())
  assert t['plain']==t['native']
  lines=[]
  for j,(good,bad) in enumerate(zip(t['local']['observations'],t['crossed']['observations'],strict=True)):
   assert good['returned']==good['intended']==bad['returned']==bad['peer']==t['oracle'][j]
   assert good['peer']==bad['intended']==t['local']['initial'][0]
   lines.extend([good['returned'],good['intended']])
  data=base+(''.join(line+'\n' for line in lines)).encode()
  target=out/(fixture+'.txt')
  if target.exists():assert target.read_bytes()==data
  else:target.write_bytes(data)
