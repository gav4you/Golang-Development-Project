"""Materialize the shared site from a reproducible catalog and compare every file."""
from pathlib import Path
import sys,json,hashlib,struct
from generate import html,digest
src,dst=map(Path,sys.argv[1:3])
n,v=map(int,sys.argv[3:5])
assert 1<=n<=10000 and v in (1,2)
dst.mkdir()
entry=json.loads((src/'manifest.json').read_bytes())['shared']
runtime=(src/entry).read_bytes()
assert entry=='course-'+digest(runtime)+'.js'
(dst/entry).write_bytes(runtime)
with (src/'report.jsonl').open() as f:
 for c in range(1,n+1):
  for rev in (1,2):
   row=json.loads(next(f))
   assert (row['course'],row['version'])==(c,rev)
   r=row['shared'];assert r['js']==entry and len(runtime)==r['jsBytes']
   ids=[hashlib.sha256(str(100*(c-1)+j).encode()).digest() for j in range(100)]
   if rev==2:ids[0]=hashlib.sha256(f'{(c-1)*100}edit'.encode()).digest()
   b=struct.pack('>II',c,rev)+b''.join(ids)
   assert r['payload']=='cues-'+digest(b)+'.bin' and len(b)==r['payloadBytes']
   (dst/r['payload']).write_bytes(b)
   if v==rev:
    meta=f'<meta data-course="{c}" data-revision="{v}" data-cues="{digest(b)}">'
    page=html.replace('@ENTRY@',entry).replace('Course 1',f'Course {c}').replace('in course 1<',f'in course {c}<').replace('<title>',meta+'<title>').encode()
    assert digest(page)==r['htmlSHA'] and len(page)==r['htmlBytes']
    d=dst/'course'/str(c)
    d.mkdir(parents=True)
    (d/'index.html').write_bytes(page)
files=[p for p in dst.rglob('*') if p.is_file()]
print(json.dumps(dict(active=v,courses=n,files=len(files),bytes=sum(p.stat().st_size for p in files))))
