from pathlib import Path as P
from hashlib import sha256
import json,base64,re,sys
if not __debug__:raise RuntimeError("enable assertions")
def sha(b):return sha256(b).hexdigest()
def sri(b):return 'sha256-'+base64.b64encode(sha256(b).digest()).decode()
def cut(b,x,y):
 assert b.count(x)==b.count(y)==1
 i,j=b.index(x),b.index(y);assert i<j
 return b[i:j]
pkg=b'// example.org/div13/'
first,last=pkg+b'registry.ts',pkg+b'course.ts'
page=P('m/prev/plan/page.js').read_bytes()
assert sha(page)=='3e90d12b2f0348d413cf814e3879e46821b93fcbfeff5bdeb99faa23ecd33852'
def extract(b):
 r=cut(b,first,last)
 assert r.count(b'function Start() {')==1
 i=r.index(b'function Start() {')
 j=r.index(b'\n}\n',i)+3
 return r[:i]+r[j:],r[i:j]
a,b,u=[P('archive',x,'div13.js').read_bytes() for x in ('order','override','unordered')]
assert sha(a)=='f4e9eb2b7771ed955bd12daf47d0ec2cd6d62b145e4d0ba7777b4a1decd66a6b'
assert sha(b)=='0e05a2d4122ce56abfa36fcef1d6d43447989f293691aaaf9dc38063d2b33761'
ra,action=extract(a)
rb,actionb=extract(b)
assert action==actionb and cut(page,first,last)==rb and a.replace(cut(a,first,last),b'')==b.replace(cut(b,first,last),b'')
def tags(r):return b''.join(re.findall(rb'^  Install([MPZ])\(\);$',r,re.M)).decode()
def native(x):return P('archive',x,'native.txt').read_text().splitlines()
def accept(source,case):
 r,_=extract(source)
 assert 'Course 1 base|shared'+''.join('|set'+x for x in tags(r))==native(case)[0]
 assert (sha(source),case) in [(sha(a),'order'),(sha(b),'override')]
 return tags(r)
assert accept(a,'order')=='MZ' and accept(b,'override')=='MPZ'
for s,c in [(u,'unordered'),(b,'order'),(a,'override'),(a+b' ','order'),(b.replace(b'|setP',b'|setQ'),'override')]:
 try:accept(s,c)
 except AssertionError:continue
 raise ValueError('unexpectedly accepted')
# Keep the original startup point and the whole runtime around it.
def common(r):
 h=r[:r.index(pkg+b'middle.ts')]
 return h.replace(cut(h,b'function InstallM()',b'function $init1()'),b'')+P('shared.js').read_bytes()
assert common(ra)==common(rb)
codes={'MZ':page.replace(rb,ra),'MPZ':page,'shared':page.replace(rb,common(rb))}
for key,v in codes.items():
 assert v.count(b"play.onclick=async()=>{")==v.count(b"stop.onclick=cancel;")==1
 codes[key]=v.replace(b"play.onclick=async()=>{",b"play.onclick=async function onPlay(e){if(e?.currentTarget!==play||play.onclick!==onPlay)return;").replace(b"stop.onclick=cancel;",b"stop.onclick=function onStop(e){if(e?.currentTarget===stop&&stop.onclick===onStop)cancel()};")
def tag(code):
 return f'<script type=module integrity="{sri(code)}" src="../../course-{sha(code)}.js"></script>'.encode()
def transform(doc,steps,mode):
 assert mode in ['exact','shared','winner'] and steps in ['MZ','MPZ']
 assert doc.count(tag(page))==1 and doc.count(b'<script')==1 and doc.count(b'<meta data-course=')==1 and b'data-steps' not in doc
 if mode=='shared':doc=doc.replace(b'<meta data-course=',f'<meta data-steps="{steps}" data-course='.encode())
 key=steps if mode=='exact' else ('shared' if mode=='shared' else 'MZ')
 return doc.replace(tag(page),tag(codes[key]))
def emit(dest,mode,profiles):
 root=P(dest);root.mkdir()
 rows=[]
 def put(p,data,why):
  f=root/'public'/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(data)
  rows.append(dict(path=p,sha256=sha(data),bytes=len(data),why=why))
 for key in (sorted(set(profiles)) if mode=='exact' else ['shared']):
  js=codes[key];put('course-'+sha(js)+'.js',js,'Open startup '+key+' and controls')
 for line in P('m/preview/downloads.jsonl').read_text().splitlines():
  item=json.loads(line);p=item['path']
  if p.endswith('.js'):continue
  data=P('m/preview/public',p).read_bytes();assert sha(data)==item['sha256']
  why=item['why']
  if p.endswith('.html'):
   i=int(p.split('/')[1]);steps=profiles[i-1]
   data=transform(data,steps,mode)
   why='Open selected titles and startup '+steps
  put(p,data,why)
 (root/'downloads.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
if __name__=='__main__':
 root=P(sys.argv[1]);root.mkdir()
 targets=P('routes.txt').read_text().splitlines()
 profiles=[accept({'order':a,'override':b,'unordered':u}[t],t) for t in targets]
 assert profiles==['MZ','MPZ']
 for mode in ['exact','shared']:emit(root/mode,mode,profiles)
 print(json.dumps(dict(inputs={k:sha(v) for k,v in [('order',a),('override',b),('unordered',u)]},action=sha(action),orders=list(map(tags,[ra,rb,extract(u)[0]])),negative=5,codes={k:[sha(v),len(v)]for k,v in codes.items()}),indent=2))
