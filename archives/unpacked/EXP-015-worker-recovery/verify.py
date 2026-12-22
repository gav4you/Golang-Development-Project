import sys,json,hashlib
size=json.load(open("scene.json"))["position_bytes"]
def verify(path):
 d=json.load(open(path))
 assert d['size']==size and d['fullReset']==size+8
 assert [t['mode'] for t in d['trials']]==['sweep','repair','churn','packed','limit63','limit64','spans64','edges64','exhaust']
 for t in d['trials']:
  mode=t['mode']
  assert t['totalMs']<=5000 and t['capacity']==t['peakInFlight']==524288
  assert t['lost']==(524288 if mode=='exhaust' else 262144)
  assert t['pauses']==([['A',131072],['B',131072]] if mode=='exhaust' else [['A',131072]])
  if mode=='exhaust':
   assert t['fallback']=='pool exhausted' and not t['commits']; continue
  if mode in ('churn','limit64','edges64'):
   assert not t['commits'] and all(s['turns']==98 and s['fallback']=='rewrite limit' for s in t['scenes']); continue
  for name,fill in [('A',11),('B',71)]:
   cuts=[c for c in t['commits'] if c['scene']==name]
   assert len(cuts)==(1 if mode=='sweep' else 2)
   # Independently reconstruct the edit positions and values from the workload formula.
   arr=bytearray([fill])*size
   rev=0
   def put(base):
    nonlocal rev
    pos=base+31*rev%4096
    rev+=1
    arr[pos]=(arr[pos]*3+rev)%256
   if name=='A':put(0)
   for step in range(48 if mode=='sweep' else 49):
    for j in range({'packed':2,'limit63':63,'spans64':64}.get(mode,1)):
     put((j%2)*262144+(j//2)*4096)
   for i,c in enumerate(cuts):
    if i:put(48*262144)
    assert c['revision']==rev and hashlib.sha256(arr).hexdigest()==c['reference']
    assert (c['actual']==c['reference'])==c['exact']==(mode!='sweep')
 return {k:v for k,v in d.items() if k!='engine'}
def strip(v):
 if isinstance(v,dict):return {k:strip(x) for k,x in v.items() if k not in ('ms','totalMs')}
 if isinstance(v,list):return list(map(strip,v))
 return v
expected=strip(verify('trial1.json'))
for file in ['trial2.json','trial3.json']+sys.argv[1:]:
 assert strip(verify(file))==expected
print('Three archived runs and any supplied replays agree excluding times and engine. Python reconstructed all published reference digests including the negative controls.')
