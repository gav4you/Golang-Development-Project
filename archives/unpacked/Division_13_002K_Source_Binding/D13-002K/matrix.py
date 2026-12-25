from pathlib import Path as P
import subprocess as sp,hashlib,json,sys,shutil
if not __debug__:raise RuntimeError('assertions required')
sha=lambda b:hashlib.sha256(b).hexdigest()
seed=P('app/j/prior/base/seed')
native=(seed/'native.txt').read_bytes()
early=native.decode().splitlines()
opening='base|shared|setM|setP|setZ'
suffix=early[1].split(' [',1)[1]
def expected(n):
 state=opening+('|setP' if n=='js' else '')
 out=['Course 1 '+state]
 for i in range(1,33):
  if i==n:state+='|renew'
  state+='|play'+('|P' if n=='js' else '|Z')
  out.append('Ready '+state+' ['+suffix)
 return ('\n'.join(out)+'\n').encode()
def replace(s,old,new):
 assert s.count(old)==1,(old,s.count(old))
 return s.replace(old,new)
def execute(js,mode):
 p=sp.run(['node','--input-type='+mode],input=b"Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});\n"+js,capture_output=True,timeout=15)
 assert not p.stderr and not p.returncode,p.stderr[:500]
 return p.stdout
def sourcehash(root):
 return sha(json.dumps([(str(p.relative_to(root)),sha(p.read_bytes()))for p in sorted(root.rglob('*')) if p.is_file()]).encode())
from edits import mutate
def change(s,n,g):
 # This is a paired model of the explicit Go change, never a compiler output.
 if n=='js':
  a='registry.InstallZ();' if g else 'InstallZ();'
  s=replace(s,a,a+('registry.' if g else '')+'InstallP();')
 elif n:
  a='state = state + ("|play");' if g else 'state = state + "|play";'
  trigger=opening+'|play|Z'*(n-1)
  s=replace(s,a,'if(state==='+json.dumps(trigger)+')state+="|renew";'+a)
 if g:
  # Preserve generated scheduler. Add calls after the second completed print.
  a='\n\t\t\t_r$4;\n\t\t\t$s = -1; return;'
  s=replace(s,a,'\n\t\t\t_r$4;\n for(let i=2;i<32;i++){const v=course.Play(); if(typeof v!=="string")throw Error("async");console.log(v)}\n\t\t\t$s = -1; return;')
 else:
  a=next(l for l in s.splitlines() if 'printStd(1, ($f$2 = Play()' in l)
  s=replace(s,a,'for(let i=1;i<32;i++){'+a+'}')
 return s.encode()
out=P(sys.argv[1]);out.mkdir()
records=[]
compilers={'div13.js':'module','gopher.js':'commonjs'}
for c in [P('pairs/order'),P('pairs/order-fixed'),seed]:
 obs=(c/'native.txt').read_bytes()
 for v in ('native21','native27'):assert (c/(v+'.txt')).read_bytes()==obs
 for f,mode in compilers.items():
  js=(P(f) if c==seed and f=='gopher.js' else c/f).read_bytes()
  actual=execute(js,mode)
  assert (actual==obs)==(c.name!='order')
  records.append(dict(case=c.name,file=f,source=sourcehash(c/'src'),native=sha(obs),js=sha(js),output=sha(actual),startup=actual.splitlines()[0].decode(),match=actual==obs))
assert records[0]['native']==records[2]['native'] and records[0]['source']!=records[2]['source']
(out/'archived.json').write_text(json.dumps(records,indent=1)+'\n')
for n in [0,2,3,4,7,16,32,33,'js']:
 d=out/str(n);d.mkdir()
 shutil.copytree(seed/'src',d/'src')
 mutate(d/'src',n)
 (d/'src/native.go').write_text('package main\nimport ("example.org/div13/course"; "fmt")\nfunc main(){fmt.Println(course.Open()); for i:=0;i<32;i++ {fmt.Println(course.Play())}}\n')
 result=dict(model=n,source=sourcehash(d/'src'),driver={})
 exp=expected(n)
 (d/'want.txt').write_bytes(exp)
 for f,mode in compilers.items():
  js=(P(f) if f=='gopher.js' else seed/f).read_text()
  driver=change(js,n,f=='gopher.js')
  txt=execute(driver,mode)
  assert txt==exp,(n,f,len(txt),len(exp))
  result['driver'][f]=dict(input=sha(driver),observed=sha(txt))
 lines=exp.splitlines(keepends=True)
 result['prefix']=b''.join(lines[:3])==native
 result['firstDifference']=next((i for i,(a,b) in enumerate(zip(lines,expected(0).splitlines(keepends=True))) if a!=b),None)
 result['events']=[sha(x.rstrip(b'\n')) for x in lines]
 (d/'result.json').write_text(json.dumps(result,indent=1)+'\n')
 print(n,result['prefix'],result['firstDifference'])
