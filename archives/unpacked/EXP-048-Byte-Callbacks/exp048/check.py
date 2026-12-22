from pathlib import Path as P
import json,sys
if not __debug__:raise RuntimeError('assertions required')
d=P(sys.argv[1])
x=json.loads((d/'v8.json').read_text())
assert (d/'v8.json').read_bytes()==(d/'jsc.json').read_bytes()
rows=x['rows']
assert len(rows)==84
for w in ['local','foreign']:
 def get(test,mode):
  (r,)=[r for r in rows if (r['where'],r['id'],r['mode'])==(w,test,mode)]
  return r
 for t,n in [('stream',3208),('whole',3208),('part',2),('empty',0)]:
  a=get(t,'any')
  if w=='foreign':assert a['info']['type']=='map[string]interface {}'
  else:assert a['same'] and a['equal'] and (not n or a['visible']) and a['info']['cap']==n
  for m in ('typed','guard'):
   r=get(t,m)
   assert r['info']==dict(type='bytes',len=n,cap=n)
   assert r['equal'] and r['extent']==n and not r['same'] and not r.get('visible',False)
   assert r['localBrand']==(w=='local')
   if m=='guard':assert r['entered']
 assert get('stream','typed')['from']==16384 and get('whole','typed')['from']==3208
 assert get('raw','typed')['length']==0 and get('wide','typed')['preview']==[1,255]
 for t in ['raw','wide','data','clamped','list','fake','proxy','resizable','detached','nil']:
  r=get(t,'guard')
  assert r['error'] in ('RangeError','TypeError') and not r['entered']
assert x['refused']==['RangeError']*7
assert [(a['kind'],a['cap'],a['backing'],a['original']) for a in x['outgoing']]==[
 ('ordinary',12601356,12607500,77),('limited',4096,12607500,77),('copied',4096,4096,41),('spare',4104,4104,41)]
assert all(a['snapshot']==41 and a['snapshotExtent']==4096 for a in x['outgoing'])
assert len(json.loads((d/'workers.json').read_bytes()))==21
print('84 matching observations per engine. Each guard accepted 8 valid and rejected 20 invalid calls.')
