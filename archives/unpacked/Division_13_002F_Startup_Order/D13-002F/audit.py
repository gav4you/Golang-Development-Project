import json,sys,hashlib
from pathlib import Path
def check(file,stored=False):
 data=json.loads(Path(file).read_text())
 rows=data['visits']
 assert len(rows)==6 and {(x['base'],x['test']) for x in rows}=={(base,k) for base in ('/','/repo/') for k in ('normal','leave','replace')}
 for r in rows:
  assert r['valid'] and (not stored or r['wait']>=30000)
  assert [h['phase'] for h in r['hits']]==['open','open','first']
  assert [h['sent'] for h in r['hits']]==[234,632,3882]
  for h in r['hits']:
   path=h['path']
   assert path.startswith(r['base'])
   f=Path('public')/path[len(r['base']):]
   assert hashlib.sha256(f.read_bytes()).hexdigest()==h['sha256']
  assert [u['ref'] for u in r['ui']]==([0,1,2] if r['test']=='normal' else [0,1])
  del r['firstMs'],r['wait']
 return rows
assert check('transfer.json',True)==check(sys.argv[1])
print('Matched byte counts, file hashes, outputs and request phases on both mounts')
