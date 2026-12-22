import numpy as np
import json,hashlib,csv,math
from pathlib import Path
def sha(a):return hashlib.sha256(a.tobytes()).hexdigest()
src=np.fromfile("positions.bin",dtype="<u4").reshape(-1,3)
want=src[:,[1,2,0]]
records={}
for row in csv.DictReader(open('observed.csv')):
 name=row.pop('arm')
 got=np.fromfile(name+'.bin',dtype='<u4').reshape(-1,3)
 assert got.shape==want.shape
 bad=np.flatnonzero(np.any(got!=want,axis=1))
 assert bool(len(bad))==(name in ('restart','wrongVec3'))
 if len(bad):
  # Reconstruct negative controls from byte steps without using the shader.
  flat=src.flatten();stride=4 if name=='wrongVec3' else 3
  step=65536 if name=='restart' else len(flat)
  for pos in range(0,len(flat),step):
   a=flat[pos:pos+step]
   triple=a[:len(a)//stride*stride].reshape(-1,stride)
   triple[:,:3]=triple[:,[1,2,0]]
  assert np.array_equal(got.ravel(),flat)
 records[name]={**{k:int(v) for k,v in row.items()},'wrongVertices':len(bad),'firstBad':bad[:5].tolist(),'sha256':sha(got)}
assert set(records)==set('wrongVec3 restart aligned full padded reassembled'.split())
assert records['aligned']['dispatches']==records['restart']['dispatches']==49
cap=262144
alignment=math.lcm(4096,12,256)
chunk=cap//alignment*alignment
assert chunk==258048
def blocks(n,k):return (12*n+k-1)//k
counter=next(n for n in range(1,len(src)) if blocks(n,chunk)>blocks(n,cap))
assert counter==21505
print(json.dumps(dict(input=sha(src),expected=sha(want),vertices=len(src),numpy=np.__version__,arms=records,firstExtraChunkAtVertices=counter,positionSavings=records['padded']['bytes']-src.nbytes),indent=2))
