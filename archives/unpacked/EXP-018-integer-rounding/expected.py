# Build one extra manifest entry in the original lab format. No original files are edited.
import json,csv,re
from pathlib import Path
p=Path('qualification/fixtures/common/f32_narrow/main.go').read_text()
values=[x.strip() for group in re.findall(r'var [su] = \[\]u?int64\{([^}]*)\}',p) for x in group.split(',')]
assert len(values)==8
with open('vectors.csv') as f:
 rows={r['x']:r for r in csv.DictReader(f)}
def pair(v):
 return '/'.join(format(int(rows[v][k]),'08x') for k in ('direct','via64'))
print(json.dumps([dict(id='f32_narrow',profile='common',expected='QUAL:f32_narrow:'+','.join(map(pair,values)),description='Direct and staged integer casts to binary32. Predicted bits, pending native Go.')],indent=2))
