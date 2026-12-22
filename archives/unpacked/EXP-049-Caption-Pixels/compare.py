"""Check registered, equal-size video crops at a single timestamp."""
from pathlib import Path
import sys,json
from PIL import Image
import numpy as np
def read(p):return np.asarray(Image.open(p).convert('L'),dtype=np.int16)
def compare(blank,both,left,right):
 imgs=[read(p) for p in (blank,both,left,right)]
 bg,full,l,r=imgs
 H,W=bg.shape
 if any(a.shape!=bg.shape for a in imgs) or abs(W*9-H*16)>16:raise ValueError('align all video crops first')
 def inspect(a,b):
  y,x=np.nonzero(np.abs(a-b)>=32)
  if not len(y):return ['none',0]
  where='ambiguous'
  for name,x0,y0 in [('left',5,10),('right',55,80)]:
   if x.min()>=x0*W/100-1 and x.max()+1<=(x0+40)*W/100+1 and y.min()>=y0*H/100-1 and y.max()+1<=(y0+15)*H/100+1:where=name
  return [where,len(x)]
 tests=[inspect(l,bg),inspect(full,r),inspect(r,bg),inspect(full,l)]
 placement=[a[0] for a in tests]==['left','left','right','right']
 return {'soloLeft_removeLeft_soloRight_removeRight':tests,'placement':placement}
if __name__=='__main__':
 if len(sys.argv)==5:
  r=compare(*sys.argv[1:]);print(json.dumps(r));sys.exit(0 if r['placement'] else 1)
 d=Path(sys.argv[1])
 rows={}
 for m in ['vtt','ass']:
  for k in ['twin','distinct','twin-swap','distinct-swap']:
   r=compare(d/'blank.png',*[d/f'{k}-{m}-{x}.png' for x in ('both','left','right')])
   assert r['placement']==(m=='ass' and not k.endswith('swap'))
   rows[k+'-'+m]=r
 print(json.dumps(rows,indent=1))
