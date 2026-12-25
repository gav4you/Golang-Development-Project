import numpy as np, json,hashlib,sys
from pathlib import Path as P
root=P(sys.argv[1])
def get(k):return np.fromfile(root/k,'<f4').reshape(1025,1025,3)
def hx(b):return hashlib.sha256(b).hexdigest()
def slopes(t,second):
 # up-pointing normal (-dx,1,-dz). Opposite diagonal corner for the second face.
 y=t.astype('d')*1024
 dx=np.diff(y,axis=1);dz=np.diff(y,axis=0)
 return (dx[1:,:],dz[:,1:]) if second else (dx[:-1,:],dz[:,:-1])
def score(y,z):
 d=abs(y.astype('d')-z)*1024
 worst=0;count=0;face=-1
 for side in [0,1]:
  a,b=slopes(y,side);c,e=slopes(z,side)
  cross=np.sqrt((b-e)**2+(c-a)**2+(a*e-b*c)**2)
  deg=np.degrees(np.arctan2(cross,1+a*c+b*e))
  count+=int((deg>0.1).sum())
  if deg.max()>worst:worst=float(deg.max());face=int(deg.argmax())*2+side
 return dict(maxCells=float(d.max()),badHeight=int((d>1/32).sum()),worstDegrees=worst,badNormals=count,worstFace=face)
xyz=get('xyz')
def regular(t):
 i=np.arange(1025,dtype='<f4')/1024
 return bool((t[:,:,0].view('u4')==i[None,:].view('u4')).all() and (t[:,:,2].view('u4')==i[:,None].view('u4')).all())
assert regular(xyz)
edit=xyz.copy();edit[8,66,0]+=1/4096
assert not regular(edit)
report={'lateralFallback':True}
for k in ['xyz','f32','half','fixed','tile16','tile32']:
 src=(root/k).read_bytes()
 actual=get(k+'.out')
 assert regular(actual)
 if k in ['xyz','f32']:assert actual.tobytes()==xyz.tobytes()
 elif k.startswith('tile'):
  b=int(k[4:])
  target=np.rint(xyz[:,:,1].astype('d')*1048576).astype('i4')
  delta=np.frombuffer(src,dtype='<i2',count=1050626)
  assert delta[-1]==0
  refs=np.frombuffer(src,dtype='<i4',offset=2101252).reshape(1024//b+1,-1)
  assert np.array_equal(delta[:-1].reshape(target.shape)+refs.repeat(b,0).repeat(b,1)[:1025,:1025],target)
  assert np.array_equal(actual[:,:,1],target.astype('d')/1048576)
 else:
  val=np.frombuffer(src,dtype='<f2' if k=='half' else '<i2')
  assert val[-1]==0 and len(src)%4==0
  height=val[:-1].astype('f')
  if k=='fixed':height/=524288
  assert actual[:,:,1].tobytes()==height.tobytes()
 report[k]=dict(bytes=len(src),input=hx(src),output=hx(actual),changed=int((actual.view('u4')!=xyz.view('u4')).sum()),**score(xyz[:,:,1],actual[:,:,1]))
# Fixed point has a constructive near-flat failure near its rounding boundary.
t=np.array([[.49999,.50001],[.50001,.49999]],dtype='f')/524288
report['flat']=score(t,np.rint(t*524288)/524288)
for b in (16,32,64):
 q=np.rint(xyz[:,:,1].astype('d')*1048576).astype('i4')
 spans=[int(np.ptp(q[z:z+b,x:x+b])) for z in range(0,1025,b) for x in range(0,1025,b)]
 report['span'+str(b)]=[max(spans),sum(v>65535 for v in spans),len(spans)]
print(json.dumps(report,indent=2))
