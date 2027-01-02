from pathlib import Path
from hashlib import sha256
import sys,json
def h(s):return sha256(s.encode()).hexdigest()
def get(n):return (Path('cmd/catalog')/n).read_text()
def create(out,n,worker,edit=0):
 out.mkdir()
 source=Path('public')
 old=next(source.glob('course-*.js'));act=next(source.glob('action-*.js'))
 page=(source/'course/1/index.html').read_text()
 core=old.read_text()
 assert h(core) in old.name and h(act.read_text()) in act.name
 a=act.read_text()
 prefix=a[:a.index(" [000:")];tail=a[a.rindex("]")+1:]
 manifest=[]
 def put(name,s):
  p=out/name;p.parent.mkdir(exist_ok=True,parents=True);p.write_text(s)
 for c in range(1,n+1):
  ids=[h(str((c-1)*100+i)+('edit' if c==edit and i==0 else '')) for i in range(100)]
  cue=''.join(' [%03d:%s]'%(10*i,x) for i,x in enumerate(ids))
  action=prefix+cue+tail
  if c==1 and edit!=1:assert action==a
  x='action-'+h(action)+'.js'
  entry=core.replace('Course 1 ',f'Course {c} ').replace(act.name,x)+(get('register.js') if worker else '')
  y='course-'+h(entry)+'.js'
  titles='<ol>'+''.join(f'<li>Lesson {i+1} in course {c}</li>' for i in range(100))+'</ol>'
  doc=page.replace('Course 1',f'Course {c}').replace(old.name,y).replace('<output>',titles+'<output>')
  put(f'course/{c}/index.html',doc);put(y,entry);put(x,action);manifest.extend([y,x])
 if worker:
  put('sw.js','const directory=null;\n'+get('sw.js'))
  for count in (1,100,n):
   if count<=n:put(f'control-{count}.txt','const directory=new Set('+json.dumps(manifest[:count*2],separators=(',',':'))+');\n'+get('sw.js'))
 return manifest
if __name__=='__main__':
 base=Path(sys.argv[1]);base.mkdir()
 for n in (1,100,10000):
  for w in [True,False]:
   names=create(base/(('worker' if w else 'plain')+str(n)),n,w)
   assert len(set(names))==2*n
 # A fresh 10k worker build with only the last course's first cue changed.
 after=create(base/'after',10000,True,10000)
 stable=[l for l in (base/'worker10000').glob('*.js')]
 assert len(stable)==20001
 assert sum((base/'after'/f.name).exists() for f in stable)==19999
 for c in [1,5000]:assert (base/'worker10000'/f'course/{c}/index.html').read_bytes()==(base/'after'/f'course/{c}/index.html').read_bytes()
 print('3 sizes, plain and worker, plus edited 10k worker tree generated')
