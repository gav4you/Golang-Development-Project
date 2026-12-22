from pathlib import Path
import json,sys
def stable(path):
 data=json.loads(Path(path).read_text())
 rows=data['rows']
 assert len(rows)==18
 assert sum(len(r['requests']) for r in rows)==54
 assert {r['base'] for r in rows}=={'/','/repo/'}
 for row in rows:
  assert row.pop('idleMs')>=data['idle']>=30000
  assert not any(q['phase'] in ['idle','repeat'] for q in row['requests'])
  negative=row['key'] in ['override/omit','override/late']
  for page in row['pages']:
   assert len(page.pop('times'))==2 and page.pop('openMs')>0
   assert page['bindings']==1 and len(page['ui'])==3
   assert all(v['native']!=negative for v in page['ui'])
  if row['cancel']:assert row['first']==0 and row['requests'][-1]['phase']=='cancel'
  if row['key']=='both':assert len(row['pages'])==2 and len(row['requests'])==5
  if not negative and not row['cancel'] and row['key']!='both':
   js=sum(q['gzip'] for q in row['requests'] if q['phase']=='open' and q['path'].endswith('.js'))
   assert js<=50000 and row['opening']<=150000
 for case in ['order','override']:
  for base in ['/','/repo/']:
   bykey={r['key']:r for r in rows if r['base']==base and not r['cancel']}
   b=bykey[case+'/bundle'];s=bykey[case+'/split']
   assert s['opening']<b['opening'] and s['first']>0 and b['first']==0
   assert b['pages'][0]['ui']==s['pages'][0]['ui']
 return data
ref=stable('raw/trace1.json')
for name in ['raw/trace2.json']+sys.argv[1:]:
 assert stable(name)==ref,name
print('All request paths, phases, counts, gzip bodies, digests, bindings and UI traces match. Timing excluded.')
