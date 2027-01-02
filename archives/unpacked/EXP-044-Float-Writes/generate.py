import json,struct,random,sys,re
from pathlib import Path as P
if not __debug__:raise RuntimeError()
out=P(sys.argv[1]);out.mkdir()
def rounded(x,p):
 u=1<<max(0,abs(x).bit_length()-p)
 q,r=divmod(abs(x),u)
 return (-1 if x<0 else 1)*u*(q+int(2*r>u or (2*r==u and q%2)))
def bits(x):
 if x==0:return 0
 a=abs(x); e=a.bit_length()-1
 m=(a<<23)>>e
 assert (m<<e)==(a<<23)
 return ((x<0)<<31)|((127+e)<<23)|(m-(1<<23))
def words(x):
 return bits(rounded(x,24)),bits(rounded(rounded(x,53),24))
def triple(x):return '%08x%08x%08x'%(*words(x),words(x)[0])
archive=re.search('const data="([^"]+)"',P('seed/main.go').read_text())[1]
xs=[int(archive[i:i+17],16) for i in range(0,len(archive),17)]
assert len(xs)==2016 and ''.join(map(triple,xs))==json.load(open('seed/native-hold.json'))['observed'].replace(chr(10),'')
assert ''.join('%08x%08x%08x'%(words(x)[1],words(x)[1],words(x)[0]) for x in xs)==json.load(open('seed/goesm-hold.json'))['observed'].replace(chr(10),'')
seen=set(xs)
def build(name,arr):
 data=b''.join(struct.pack('<QII',x%(1<<64),*words(x)) for x in arr)
 (out/name).write_bytes(data)
 print(name,len(arr),sum(a!=b for a,b in map(words,arr)))
build('oldS',[x for x in xs if x<0]);build('oldU',[x for x in xs if x>=0])
rng=random.Random(44122026)
for signed in [True,False]:
 hi=1<<(64-signed);lo=-hi if signed else 0
 points={lo,hi-1,0}
 for e in range(64):
  for sign in [-1,1]:
   for off in (-4097,-2049,-2048,-2047,-2,-1,0,1,2,2047,2048,2049,4097):
    points.add(sign*(1<<e)+off)
  if e>=24:
   for k in [0,1,2,(1<<23)-2,(1<<23)-1]+rng.sample(range(1<<23),24):
    mid=(1<<e)+(2*k+1)*(1<<(e-24))
    for delta in [0,1,-1,2047,-2047,2048,-2048]:
     for sign in [-1,1]:points.add(sign*mid+delta)
 points.update(rng.randrange(lo,hi) for _ in range(16000))
 arr=sorted(x for x in points-seen if lo<=x<hi)
 rng.shuffle(arr)
 build('newS' if signed else 'newU',arr)
