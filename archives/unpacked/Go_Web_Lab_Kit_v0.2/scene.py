"""Deterministic mesh stress input. No rendering performed."""
import math,struct,hashlib,json
from pathlib import Path
n=1024
h=hashlib.sha256()
for z in range(n+1):
 for x in range(n+1):
  h.update(struct.pack('<fff',x/n,0.05*math.sin(x*.04)*math.cos(z*.04),z/n))
for z in range(n):
 for x in range(n):
  a=z*(n+1)+x
  b=a+n+1
  assert b+1<(n+1)**2
  h.update(struct.pack('<6I',a,b,a+1,a+1,b,b+1))
print(json.dumps(dict(vertices=(n+1)**2,triangles=2*n*n,position_bytes=12*(n+1)**2,index_bytes=24*n*n,sha256=h.hexdigest()),indent=2))
