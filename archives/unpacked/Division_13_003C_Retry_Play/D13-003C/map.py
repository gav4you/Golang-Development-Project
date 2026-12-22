# Derive an import-map control from the pinned page with unchanged JS.
from pathlib import Path
from hashlib import sha256
import base64,sys,json,gzip
p=Path(sys.argv[1])
d=p/'map/public';d.mkdir(parents=True)
base=p/'module'
files=json.loads((base/'report.json').read_text())
a=next(k for k in files if k.startswith('action-'))
integrity='sha256-'+base64.b64encode(bytes.fromhex(files[a]['sha256'])).decode()
tag='<script type="importmap">'+json.dumps({'integrity':{'../../'+a:integrity}},separators=(',',':'))+'</script>'
for path,f in files.items():
 b=(base/'public'/path).read_bytes()
 if path.endswith('.html'):
  b=b.replace(b'<script type=module',tag.encode()+b'<script type=module')
  f.update(sha256=sha256(b).hexdigest(),decoded=len(b),gzip9=len(gzip.compress(b,9,mtime=0)),why='Course, lesson titles and one action integrity rule')
 q=d/path;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(b)
(d.parent/'report.json').write_text(json.dumps(files,indent=2)+'\n')
