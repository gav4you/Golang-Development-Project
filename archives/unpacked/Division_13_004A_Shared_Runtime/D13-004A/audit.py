"""Check the complete static tree against an independently enumerated route contract."""
from pathlib import Path
import hashlib,struct,sys,json,tempfile,shutil
def sha(b):return hashlib.sha256(b).hexdigest()
def validate(root,n,ver):
 js='course-1c730d5977520613ea8a78f99d425d779d84319389129367156ebee122745e91.js'
 if sha((root/js).read_bytes())!=js[7:-3]:raise ValueError('runtime mismatch')
 expected={js}
 for c in range(1,n+1):
  for v in [1,2]:
   b=struct.pack('>II',c,v)+b''.join(hashlib.sha256((str(k)+('edit' if v==2 and k==(c-1)*100 else '')).encode()).digest() for k in range(100*c-100,100*c))
   key='cues-'+sha(b)+'.bin'
   expected.add(key)
   if not (root/key).is_file() or (root/key).read_bytes()!=b:raise ValueError('supported asset missing or modified')
   if v==ver:pin=sha(b)
  rel=f'course/{c}/index.html'
  expected.add(rel)
  titles=''.join('<li>Lesson %d in course %d</li>'%(i,c) for i in range(1,101))
  page=f'<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><meta data-course="{c}" data-revision="{ver}" data-cues="{pin}"><title>Course {c}</title><h1>Course {c}</h1><ol>{titles}</ol><output></output> <button disabled>Play</button> <button id="cancel" disabled>Cancel</button><script type=module src="../../{js}"></script>'
  if (root/rel).read_bytes()!=page.encode():raise ValueError('page does not pin selected course and revision')
 if {str(p.relative_to(root)) for p in root.rglob('*') if p.is_file()}!=expected:raise ValueError('unexpected files')
 return len(expected)
if len(sys.argv)>1:
 print(validate(Path(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])))
else:
 status={}
 for v in (1,2):
  base=Path('preview' if v==1 else 'upgrade')
  status[str(v)]=validate(base,2,v)
  for fault in ['course','revision','omitRetained','corrupt','extra']:
   with tempfile.TemporaryDirectory() as d:
    r=Path(d)/'test';shutil.copytree(base,r)
    p=r/'course/1/index.html'
    b=p.read_bytes()
    def pin(doc):return doc.split(b'data-cues="')[1][:64]
    other=Path('upgrade' if v==1 else 'preview')/'course/1/index.html'
    if fault=='course':p.write_bytes(b.replace(pin(b),pin((r/'course/2/index.html').read_bytes())))
    if fault=='revision':p.write_bytes(b.replace(pin(b),pin(other.read_bytes())))
    if fault=='omitRetained':(r/('cues-'+pin(other.read_bytes()).decode()+'.bin')).unlink()
    if fault=='corrupt':(r/('cues-'+pin(b).decode()+'.bin')).write_bytes(b'bad')
    if fault=='extra':(r/'unused.js').write_bytes(b'')
    try:validate(r,2,v)
    except ValueError as e:status[str(v)+fault]=str(e)
    else:raise AssertionError(fault)
 print(json.dumps(status,indent=2))
