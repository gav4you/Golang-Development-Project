"""Independent expected stdout for the future Go oracle. No native claim."""
from hashlib import sha256
from pathlib import Path
import json
s=[]
for c,v,n in [(1,1,1),(1,2,0),(2,1,2),(2,2,1),(2,1,2)]:
 t='base|shared|setM|setP|setZ'
 s.append(f'Course {c} '+t)
 cues=''.join(' [%03d:%s]'%(10*j,sha256((str(100*(c-1)+j)+('edit' if v==2 and not j else '')).encode()).hexdigest()) for j in range(100))
 for _ in range(n):
  t+='|play|Z'
  s.append('Ready '+t+cues)
for row in json.loads(Path('raw/a.json').read_text())['rows']:
 if row['mode']=='both':
  assert [sha256(x.encode()).hexdigest() for x in s]==[e['hash'] for e in row['events'] if not e['phase'].startswith('stalePin')]
  assert row['total']==6
print(*s,6,sep='\n')
