import math, numpy as np, hashlib,struct,json,sys
from pathlib import Path as P
out=P(sys.argv[1])
assert sys.byteorder=='little'
w=1025
y=np.fromiter((.05*math.sin(.04*x)*math.cos(.04*z) for z in range(w) for x in range(w)),np.float64)
xyz=np.zeros((w*w,3),np.float32)
j=np.arange(w*w)
xyz[:,0]=(j%w)/1024
xyz[:,1]=y
xyz[:,2]=(j//w)/1024
h=hashlib.sha256(xyz)
for z in range(w-1):
 for x in range(w-1):
  a=z*w+x;b=a+w
  h.update(struct.pack('<6I',a,b,a+1,a+1,b,b+1))
assert h.hexdigest()==json.loads(P('scene.json').read_text())['sha256']
xyz.tofile(out/'xyz')
def half(a):
 return np.frombuffer(b''.join(struct.pack('<e',v) for v in a),'<u2')
# Every boundary between finite positive halves, with both neighbors and both signs.
values=np.arange(0x7c00,dtype='<u2').view('<f2').astype('d')
m=np.r_[(values[1:]+values[:-1])*.5,65520.]
a=np.stack([np.nextafter(m,-np.inf),m,np.nextafter(m,np.inf)],axis=1).flatten()
v=np.r_[0.,-0.,a,-a]
for name,t in [('grid',y),('edge',v)]:
 f=t.astype('f')
 # struct.pack raises on finite overflow to infinity. Saturate to signed infinity only at the exact threshold.
 def rounded(t):
  return half(np.where(abs(t)>=65520,np.copysign(np.inf,t),t))
 direct=rounded(t);via=rounded(f)
 rec=np.empty(len(t),dtype=[('v','<f8'),('d','<u2'),('s','<u2'),('q','<i2')])
 rec['v']=t;rec['d']=direct;rec['s']=via
 if name=='grid':
  rec['q']=np.rint(f.astype('d')*524288).astype('<i2')
  np.pad(via,(0,1)).tofile(out/'want.half')
  np.pad(rec['q'],(0,1)).tofile(out/'want.fixed')
  f.tofile(out/'want.f32')
 else:rec['q']=0
 rec.tofile(out/name)
 diff=np.flatnonzero(direct!=via)
 print(name,len(t),len(diff),[(int(i),float(t[i]),hex(int(direct[i])),hex(int(via[i])))for i in diff[:3]])
