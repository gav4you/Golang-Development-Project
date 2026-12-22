import sys,hashlib,json,importlib.util
from pathlib import Path as P
if not __debug__:raise RuntimeError('enable checks')
sha=lambda b:hashlib.sha256(b).hexdigest()
def emit(root,name,n=2,v=1):
 d=root/name;d.mkdir(parents=True)
 plan=P('plan')
 source=plan.joinpath('original.js').read_bytes()
 pin=json.load(open(plan/'page.json'))
 assert sha(source)==pin['input']
 def apply(b,ranges):
  assert sha(b)==pin['input']
  end=len(b)
  for f in ranges[::-1]:
   a,z=f['start'],f['end']
   assert 0<=a<z<=end
   b=b[:a]+b[z:];end=a
  assert sha(b)==pin['output']
  return b
 if name=='page':
  for b,r in [(source+b' ',pin['drops']),(source,pin['drops'][:-1]),(source,pin['drops'][::-1])]:
   try:apply(b,r)
   except AssertionError:continue
   raise RuntimeError('accepted invalid patch')
  js=apply(source,pin['drops'])
  assert js==(plan/'page.js').read_bytes()
 else:js=(plan/(name+'.js')).read_bytes()
 script='course-'+sha(js)+'.js'
 with (d/'downloads.jsonl').open('w') as log:
  def put(path,b,why):
   f=d/'public'/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
   assert f.read_bytes()==b
   print(json.dumps(dict(path=path,sha256=sha(b),bytes=len(b),why=why),separators=(',',':')),file=log)
  put(script,js,'Open shared registry and controls')
  old=P('app/preview/public/course/1/index.html').read_text()
  oldpin=old.split('data-cues="')[1][:64]
  import struct
  for i in range(1,n+1):
   for rev in (1,2):
    cue=struct.pack('>II',i,rev)+b''.join(hashlib.sha256((str(100*(i-1)+j)+('edit' if j==0 and rev==2 else '')).encode()).digest() for j in range(100))
    put('cues-'+sha(cue)+'.bin',cue,f'Play course {i} revision {rev}')
    if rev!=v:continue
    html=old.replace('Course 1','Course '+str(i)).replace('in course 1<','in course '+str(i)+'<').replace('data-course="1"',f'data-course="{i}"').replace('data-revision="1"',f'data-revision="{v}"').replace(oldpin,sha(cue)).replace(pin['input'],sha(js)).encode()
    put(f'course/{i}/index.html',html,'Open selected titles')
    if name!='page':
     put(f'heads/{i}.txt',f'{i} 1 1797757200 {sha(html)}'.encode(),'Optional navigation')
if __name__=='__main__':
 for name in ['original','graph','slice','page']:emit(P(sys.argv[1]),name)
