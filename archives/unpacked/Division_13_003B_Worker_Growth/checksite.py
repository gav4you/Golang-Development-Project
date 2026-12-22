"""Compare proposed Go output to the independent fixture, including the private report."""
from pathlib import Path
import hashlib,json,sys
site,reference=map(Path,sys.argv[1:])
public=site/'public'
def inventory(base):
 return {f.relative_to(base).as_posix() for f in base.rglob('*') if f.is_file() and not f.name.startswith('control-')}
files=inventory(reference)
assert files==inventory(public)
items=[json.loads(l) for l in (site/'downloads.jsonl').read_text().splitlines()]
assert len(items)==len(files) and {r['path'] for r in items}==files
for r in items:
 p=r['path']
 data=(public/p).read_bytes()
 assert data==(reference/p).read_bytes(),p
 assert hashlib.sha256(data).hexdigest()==r['sha256'] and len(data)==r['decoded']
 assert r['goGzip9']>0 and r['why']
print('Go site matches the independent fixture',len(files))
