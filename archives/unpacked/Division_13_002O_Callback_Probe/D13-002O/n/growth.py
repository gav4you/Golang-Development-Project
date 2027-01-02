from profiles import *
from m import emit
import struct,gzip
def bundle(n,mode):
 used={};pick=None;total=0
 for i in range(1,n+1):
  k='MZ' if i%2 else 'MPZ'
  h=sha(struct.pack('>II',i,1)+b''.join(sha256(str((i-1)*100+j).encode()).digest() for j in range(100)))
  doc=emit.canonical(i,1,h)
  old=emit.bind(doc,page,i,1,h)
  new=transform(old,k,mode)
  which=k if mode=='exact' else 'shared'
  js=codes[which]
  assert new.count(tag(js))==new.count(b'<script')==1
  assert (b'data-steps="'+k.encode()+b'"' in new)==(mode=='shared')
  used[which]=len(js)
  total+=len(new)+2*3208
  if i<=2:assert new==P('preview',mode,'public',f'course/{i}/index.html').read_bytes()
  if i==1:pick=[sha(new),sha(js),h]
 return dict(n=n,mode=mode,selected=pick,js=used,publicModel=total+sum(used.values()))
for mode in ['exact','shared']:
 rows=[bundle(n,mode)for n in (1,100,10000)]
 assert rows[0]['selected']==rows[1]['selected']==rows[2]['selected']
 print(json.dumps(rows))
