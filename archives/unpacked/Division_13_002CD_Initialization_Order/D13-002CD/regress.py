from pathlib import Path
import sys,json,hashlib
def snapshot(d,previous):
 rows={}
 for case in 'pure init global indirect shared cues cuesinit'.split():
  for p in (d/case).rglob('*'):
   rel=p.relative_to(d)
   if not p.is_file() or rel.parts[1] not in ('native.txt','auto','bundle','eligible','unsafe'):continue
   b=p.read_bytes()
   if p.name=='report.json':
    r=json.loads(b)
    if not previous:assert r.pop('effects')
    b=json.dumps(r,sort_keys=True).encode()
   rows[str(rel)]=hashlib.sha256(b).hexdigest()
 assert len(rows)>140
 return rows
d=Path(sys.argv[1])
f=Path("legacy-hashes.json")
if len(sys.argv)>2:f.write_text(json.dumps(snapshot(Path(sys.argv[2]),True),indent=1,sort_keys=True))
s=snapshot(d,False)
assert json.loads(f.read_text())==s
assert 'unsupported *ast.GoStmt' in (d/'unsupported/error').read_text() and not (d/'unsupported/auto').exists()
print(len(s),'matches against 002A/B excluding added effects field. Goroutine rejected.')
