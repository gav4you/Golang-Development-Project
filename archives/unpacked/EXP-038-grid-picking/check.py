from pathlib import Path
import sys,hashlib,numpy as np,json
if not __debug__:raise RuntimeError('assertions required')
root=Path(sys.argv[1])
def digest(v):return hashlib.sha256(v).hexdigest()
n=1024
ref=digest((root/'positions.bin').read_bytes())
assert ref=='6e401c516a8f141f075b6ad688f2e411643d1473c5d68d81f1be65abaa0e1755'
report={'positionHash':ref,'numpy':np.__version__,'runs':{}}
# Independent row-major IDs, one-based so untouched pixels stay zero.
truth=np.arange(1,2*n*n+1,dtype=np.uint32).reshape(n,n,2)
def interior(a):return np.stack((a[::2,::2],a[1::2,1::2]),axis=-1)
def read(k):return np.fromfile(folder/k,'<u4').reshape(2048,2048)
for backend in ['first','last','es']:
 folder=root/backend
 env=(folder/'env.txt').read_text().strip()
 if backend!='es':assert env.startswith('provoking='+('8e4d' if backend=='first' else '8e4e'))
 row=report['runs'][backend]={'env':env,'results':{}}
 for prefix,names in [('',('reference','strip','tiles','face','local','reset','vertex','first','last')),('warp',('warpref','warpstrip','warpface','warplast'))]:
  base=read(names[0])
  if not prefix:
   assert (base>>24==255).all()
   assert np.array_equal(interior(base&0xffffff),truth)
  else:assert (base==0).any() and (base!=0).any()
  for name in names:
   raw=read(name);ids=raw&0xffffff
   diff=int((raw!=base).sum())
   coverage=int(((raw>>24)!=(base>>24)).sum())
   a=row['results'][name]=dict(sha256=digest(raw),pixelMismatch=diff,coverageMismatch=coverage,covered=int((raw>>24!=0).sum()),distinctNonzeroIDs=int(np.unique(ids[ids!=0]).size))
   assert coverage==0
   if not prefix:
    sample=interior(ids)
    a['wrongInterior']=int((sample!=truth).sum())
    a['firstFive']=sample.flatten()[:5].tolist()
    if name=='local':
     assert np.array_equal(sample,np.broadcast_to(truth[:1],truth.shape))
     assert a['wrongInterior']==2095104 and a['distinctNonzeroIDs']==2048
    if name=='reset':assert a['wrongInterior']==2097138
    if name in ('first','last'):
     delta=0 if (backend=='first')==(name=='first') else (2 if name=='first' else -2)
     assert np.array_equal(sample,((truth.astype('int64')+delta)&0xffffff))
   supported=name in {'reference','strip','tiles','face','warpref','warpstrip','warpface'} or (name=='first' and backend=='first') or (name in ['last','warplast'] and backend!='first')
   assert (diff==0)==supported,(backend,name,diff)
for key in ['reference','warpref']:
 assert len({row['results'][key]['sha256'] for row in report['runs'].values()})==1
print(json.dumps(report,indent=2))
