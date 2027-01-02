import numpy as np, json, hashlib
from pathlib import Path
def digest(v):return hashlib.sha256(v).hexdigest()
# Reconstruct ordered triangles independently using strip parity.
w=1025
k=np.arange(2*w,dtype=np.uint32)
rows=np.arange(1024,dtype=np.uint32)[:,None]
ids=(rows+(k%2))*w+(k//2)
assert ids.max()==1050624
tris=np.lib.stride_tricks.sliding_window_view(ids,3,axis=1).copy()
tris[:,1::2,:2]=tris[:,1::2,1::-1].copy()
h=hashlib.sha256(Path('positions.bin').read_bytes());h.update(tris.tobytes())
assert h.hexdigest()==json.loads(Path(__file__).with_name('scene.json').read_text())['sha256']
height=np.fromfile('positions.bin','<u4').reshape(-1,3)[:,1]&255
report={'numpy':np.__version__,'meshSHA256':h.hexdigest(),'triangles':int(tris.size//3),'arms':{}}
for w,names in [(1025,['list','local','rebased','row','procedural']),(256,['sentinel','split'])]:
 n=w-1
 # Sample two strictly interior pixels per cell. Ignore the two diagonal ties here.
 a=np.arange(n,dtype=np.uint32)[:,None]*w+np.arange(n,dtype=np.uint32)+1
 expect=np.stack([a,a+w])
 for name in names:
  rgba=np.fromfile(name,'<u4').reshape(2*n,2*n)
  sample=np.stack([rgba[0::2,0::2],rgba[1::2,1::2]])
  missed=int(((sample&0xffffff)==0).sum())
  wrong=int(((sample&0xffffff)!=expect+1).sum())
  wrongHeight=int(((sample>>24)!=height[expect]).sum())
  ref='list' if w==1025 else 'split'
  diff=int((rgba!=np.fromfile(ref,'<u4').reshape(rgba.shape)).sum())
  report['arms'][name]=dict(hash=digest(rgba),trianglesSampled=2*n*n,missing=missed,wrongIDIncludingMissing=wrong,wrongHeightByte=wrongHeight,differentPixels=diff)
  if name=='sentinel':assert missed==wrong==1 and diff==3
  elif name=='local':assert missed==wrongHeight==0 and wrong==2*(1024-62)*1024
  else:assert missed==wrong==wrongHeight==diff==0
print(json.dumps(report,indent=2))
