from pathlib import Path
import ctypes as c, json, subprocess, sys, hashlib, random, struct, platform
def cmd(*args,src=''):
 return subprocess.run(args,text=True,input=src,capture_output=True,check=True).stdout.strip()
def js_core(src):
 lib=c.CDLL('libjavascriptcoregtk-4.1.so.0')
 def fn(name,ret,*params):
  f=getattr(lib,'jsc_'+name);f.argtypes=params;f.restype=ret;return f
 ptr=c.c_void_p
 ctx=fn('context_new',ptr)()
 val=fn('context_evaluate',ptr,ptr,c.c_char_p,c.c_ssize_t)(ctx,src.encode(),-1)
 ex=fn('context_get_exception',ptr,ptr)(ctx)
 if ex:raise RuntimeError(fn('exception_get_message',c.c_char_p,ptr)(ex).decode())
 return '.'.join(str(fn('get_'+x+'_version',c.c_uint)()) for x in ['major','minor','micro']),json.loads(fn('value_to_string',c.c_char_p,ptr)(val).decode())
# Compute the nearest multiple of a power of two, ties to the even quotient.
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
base={t['id']:t for t in json.load(open('baseline.json'))}
limits={0,1,-1,2**64-1,-2**63}
for t in ('int64','uint64'):limits.update(map(int,base[t]['expected'].split(':')[-1].split(',')))
for k in range(64):
 for v in range(2**k-2,2**k+3):
  for x in (v,-v):
   if -(1<<63)<=x<(1<<64):limits.add(x)
mid=set()
for e in range(53,64):
 step=1<<(e-23);half=1<<(e-53)
 for k in (0,1,2,3,12344,12345,(1<<23)-2,(1<<23)-1):
  center=(1<<e)+k*step+step//2
  for delta in {0,1,-1,half,-half,half-1,1-half,half+1,-half-1,2*half,-2*half}:
   x=center+delta;mid.add(x)
   if x<=2**63:mid.add(-x)
rng=random.Random(181217)
control=set()
while len(control)<20000:
 x=rng.randrange(-(1<<63),1<<64)
 if x not in limits and x not in mid:control.add(x)
groups={'anchors':sorted(limits),'midpoints':sorted(mid-limits,key=lambda x:(abs(x),x<0)),'random':sorted(control)}
xs=sum(groups.values(),[])
lines=''.join(str(x)+'\n' for x in xs)
ref=[pair(x) for x in xs]
native=[tuple(map(int,r.split())) for r in cmd(sys.argv[1],src=lines).splitlines()]
assert len(native)==len(xs)
diff=[(x,a,b) for x,a,b in zip(xs,ref,native) if a!=b]
if diff:raise RuntimeError((len(diff),diff[:3]))
source=Path('lower.js').read_text()+Path('check.js').read_text()+'\ncheck('+json.dumps(list(map(str,xs)))+')'
v8=json.loads(cmd('node','-p',src=source))
jver,jsc=js_core(source)
assert jsc==v8 and len(jsc['rows'])==len(xs)
info=dict(node=cmd('node','-v'),v8=cmd('node','-p','process.versions.v8'),javascriptCore=jver,gcc=cmd('gcc','-dumpfullversion'),arch=platform.machine(),python=platform.python_version())
report=dict(env=info,inputs=len(xs),inputSHA256=hashlib.sha256(lines.encode()).hexdigest(),nativeDifferences=len(diff),engineDifferences=0,invalidRejected=jsc['invalidRejected'],groups={})
pos=0;examples=[];allRows=[]
for name,values in groups.items():
 a=b=d=explicit=0
 for x in values:
  direct,wide=ref[pos];naive,trunc,sticky=v8['rows'][pos];pos+=1
  a+=naive!=direct;b+=trunc!=direct;d+=sticky!=direct;explicit+=naive!=wide
  if naive!=direct:examples.append((x,direct,wide))
  allRows.append([name,str(x),direct,wide,naive,trunc,sticky])
 report['groups'][name]=dict(n=len(values),numberFirstErrors=a,truncateErrors=b,stickyErrors=d,explicitWideErrors=explicit)
 assert d==0 and explicit==0
assert examples
report['examples']=[dict(x=str(x),direct=hex(p),via64=hex(q),difference=abs(rn(x,24)-rn(rn(x,53),24))) for x,p,q in [examples[0],examples[1],examples[2],examples[-1]]]
report['wrongIfStickyAppliedToExplicitWide']=len(examples)
Path(sys.argv[2]).write_text('group,x,direct,via64,numberFirst,truncate,sticky\n'+''.join(','.join(map(str,r))+'\n' for r in allRows))
print(json.dumps(report,indent=2))
