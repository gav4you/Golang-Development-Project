"""Mirror the Go stage on the two approved 004A public trees."""
from pathlib import Path as P
from hashlib import sha256
import json,sys,struct
digest=lambda b:sha256(b).hexdigest()
pin='1c730d5977520613ea8a78f99d425d779d84319389129367156ebee122745e91'
old='course-'+pin+'.js'
def transform(b,reset=True):
 if digest(b)!=pin:raise ValueError('unreviewed startup or ownership')
 pre,body=b.decode().split('{\nconst {course,revision,cues:hash}')
 assert body.endswith('reset();\n}\n')
 start=P('mount.js').read_text()
 if not reset:start=start.replace(' state=initialTrace;\n','')
 return (pre+start+'const {course,revision,cues:hash}'+body[:-2].replace('if(active)return;','if(disposed||active)return;')+P('dispose.js').read_text()).encode()
def build(out):
 out.mkdir()
 log=[]
 def emit(tree,key,b,why):
  p=out/tree/key;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
  log.append(dict(tree=tree,path=key,bytes=len(b),sha=digest(b),why=why))
 seed=(P('base/preview')/old).read_bytes()
 for bad in [seed+b'\n',seed.replace(b'CountPlay();',b'handler=middle;CountPlay();'),seed.replace(b'$init14();',b'$init12();')]:
  try:transform(bad)
  except ValueError:continue
  raise AssertionError('mutant accepted')
 for mode in ['mount','rebind']:
  js=transform(seed,mode=='mount')
  key='course-'+digest(js)+'.js'
  for v,tree in enumerate(['preview','upgrade'],1):
   src=P('base')/tree
   dest=mode+'/'+tree
   assert (src/old).read_bytes()==seed
   emit(dest,key,js,'Open • shared registration and controls')
   for c in [1,2]:
    for rev in [1,2]:
     cues=struct.pack('>II',c,rev)+b''.join(sha256((str(100*(c-1)+j)+('edit' if rev==2 and j==0 else '')).encode()).digest() for j in range(100))
     f='cues-'+digest(cues)+'.bin'
     assert (src/f).read_bytes()==cues
     emit(dest,f,cues,f'Play • course {c}, revision {rev}')
     if rev==v:
      path=f'course/{c}/index.html'
      page=(src/path).read_text()
      assert page.count(old)==1 and f'data-course="{c}" data-revision="{v}" data-cues="{digest(cues)}"' in page
      emit(dest,path,page.replace(old,key).encode(),'Open • selected course and revision')
  print(mode,key,len(js))
 (out/'downloads.json').write_text(json.dumps(log,indent=2)+'\n')
if __name__=='__main__':build(P(sys.argv[1]))
