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
 for i in range(1,34):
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
  s=replace(s,a,'\n\t\t\t_r$4;\n for(let i=2;i<33;i++){const v=course.Play(); if(typeof v!=="string")throw Error("async");console.log(v)}\n\t\t\t$s = -1; return;')
 else:
  a=next(l for l in s.splitlines() if 'printStd(1, ($f$2 = Play()' in l)
  s=replace(s,a,'for(let i=1;i<33;i++){'+a+'}')
 return s.encode()
for n in [0,33]:
 target=expected(n)
 assert target.splitlines()[:3]==native.splitlines()
 result={'expected':sha(target),'events':[sha(y)for y in target.splitlines()]}
 for f,mode in [(seed/'div13.js','module'),(P('gopher.js'),'commonjs')]:
  js=change(f.read_text(),n,mode=='commonjs')
  actual=execute(js,mode)
  assert actual==target
  result[f.name]=[sha(f.read_bytes()),sha(js),sha(actual)]
 result['firstDifference']=next((i for i,(a,b) in enumerate(zip(expected(0).splitlines(),target.splitlines())) if a!=b),None)
 assert result['firstDifference']==(n or None)
 print(json.dumps(result))
