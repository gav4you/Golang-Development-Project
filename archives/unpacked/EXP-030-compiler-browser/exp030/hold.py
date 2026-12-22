from pathlib import Path
import csv,random,json,sys
# Reuse EXP-018's independent integer oracle
def rn(x,p):
 a=abs(x);u=1<<max(0,a.bit_length()-p)
 q,r=divmod(a,u)
 q+=int(2*r>u or (2*r==u and q%2==1))
 return (-1 if x<0 else 1)*q*u
def bits(x):
 if not x:return 0
 a=abs(x);exp=a.bit_length()-1
 sig=(a<<23)>>exp
 assert (sig<<exp)==(a<<23)
 return ((x<0)<<31)|((127+exp)<<23)|(sig-(1<<23))
def pair(x):return bits(rn(x,24)),bits(rn(rn(x,53),24))
old=set(int(r['x']) for r in csv.DictReader(open('vectors.csv')))
rng=random.Random(301218)
xs=[]
for e in range(53,64):
 for k in rng.sample(range(100000,8000000),32):
  center=(1<<e)+(2*k+1)*(1<<(e-24))
  for d in [-1,0,1]:
   x=center+d
   xs.append(x)
   if e<63:xs.append(-x)
assert len(xs)==len(set(xs))==2016 and not old.intersection(xs)
if len(sys.argv)==1:
 p=Path('extra/hold')
 p.mkdir(exist_ok=True)
 (p/'go.mod').write_text('module example.com/qualification/hold\n\ngo 1.21\n')
 src=Path('extra/sweep/main.go').read_text().split('func main()')[0]
 s=''.join(('-' if x<0 else '+')+format(abs(x),'016x') for x in xs)
 (p/'main.go').write_text(src+'const data="'+s+'"\n'+r'''
func signed(n int64)float32{
 if n<0{return -narrow(uint64(-(n+1))+1)}
 return narrow(uint64(n))
}
func main(){
 chunk:=""
 for i:=0;i<len(data);i+=17{
  x:=read(data[i+1:i+17])
  var a,b,c float32
  if data[i]=='-'{
   n:=-int64(x)
   a=float32(n);b=float32(float64(n));c=signed(n)
  }else{a=float32(x);b=float32(float64(x));c=narrow(x)}
  chunk+=fmt.Sprintf("%08x%08x%08x",math.Float32bits(a),math.Float32bits(b),math.Float32bits(c))
  if len(chunk)==768{fmt.Println(chunk);chunk=""}
 }
}
''')
 Path('hold.txt').write_text(''.join('%08x%08x%08x'%(a,b,a) for a,b in map(pair,xs)))
else:
 for path in sorted(Path(sys.argv[1]).glob('*-hold.json')):
  r=json.loads(path.read_text())
  obs=r.get('observed','').replace('\n','')
  assert not r.get('errors') and len(obs)==24*len(xs),(path,len(obs),r.get('errors'))
  rows=[tuple(int(obs[24*i+j:24*i+j+8],16) for j in [0,8,16]) for i in range(len(xs))]
  errs=[sum(v[j]!=pair(x)[j%2] for v,x in zip(rows,xs)) for j in range(3)]
  print(path.stem,len(rows),errs)
  assert errs==([0,0,0] if r['tool'] in ['native','wasm'] else [672,0,0])
