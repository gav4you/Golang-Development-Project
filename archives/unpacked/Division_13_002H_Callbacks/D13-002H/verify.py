import json,sys
from pathlib import Path
def stable(path):
 data=json.loads(Path(path).read_text())
 rows=data['rows']
 assert len(rows)==26 and sum(len(r['requests']) for r in rows)==64
 assert sum(r['cancel'] for r in rows)==4
 assert len({(r['base'],r['key'],r['cancel']) for r in rows})==26
 for row in rows:
  assert row.pop('idleMs')>=data['idle']>=30000
  assert not any(q['phase'] in ('idle','repeat') for q in row['requests'])
  assert row['opening']<=150000 and row['requests'][1]['gzip']<=50000
  for page in row['pages']:
   assert len(page.pop('times'))==2 and page.pop('openMs')>0
   assert page['bindings']==1 and len(page['ui'])==3
   assert all(v['expectedMatch'] for v in page['ui'])
 return data
for i,folder in enumerate(['raw','raw/copied']):
 ref=stable(folder+'/trace1.json')
 assert ref==stable(folder+'/trace2.json')
 if len(sys.argv)>1:assert ref==stable(sys.argv[i+1])
a=json.load(open('sites/audit.json'))
def distinct(variant):
 return {row['outcome'][variant]['actionSha'] for row in a['rows'].values() if row['decision']['policy']=='split'}
assert len(distinct('selected'))==1 and len(distinct('copy'))==4
assert a['counts']=={'bundle':28,'move':1,'stub':13,'copy':28,'selected':28}
assert sum(row['decision']['policy']=='split' for row in a['rows'].values())==7
print('Verified matrix and both sets of traces, timings excluded')
