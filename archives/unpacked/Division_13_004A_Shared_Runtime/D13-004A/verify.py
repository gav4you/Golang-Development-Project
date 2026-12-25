import sys,json,hashlib
from pathlib import Path
if not __debug__:raise ValueError('enable assertions')
def check(file):
 s=json.load(open(file));rows=s['rows']
 assert s['versions']['node']=='24.24.0' and s['delay']==30000
 assert len(rows)==24 and sum(len(r['requests']) for r in rows)==132 and sum(len(r['pages']) for r in rows)==48
 times={'baked':[],'shared':[]};same={'shared':set(),'baked':set()}
 for r in rows:
  assert r.pop('idleMs')>=30000
  m,kind,req=r['mode'],r['policy'],r['requests']
  assert all(x['path'].startswith(r['base']) and x['phase'] not in ('idle','tail','repeat') for x in req)
  if kind=='retain':
   times[m].append(r['pages'][0]['ms'][0])
   same[m].add(tuple((x['sha'],x['gzip']) for x in req[:3]))
   assert sum(x['gzip'] for x in req[:2])<=150000 and req[1]['gzip']<=50000
  offset=0
  for i,p in enumerate(r['pages']):
   assert p['bindings']==1 and p['hit']==(i>0 and m=='shared')
   assert all(t>=0 for t in p.pop('ms'))
   want=[0,1,2] if kind=='retain' else [0,-1,-1] if m=='unbound' else [0,-1]
   assert [x['line'] for x in p['events']]==want
   if m=='unbound':assert all(x['head'].startswith('Ready ') for x in p['events'][1:])
   elif kind!='retain':assert p['events'][1]['head']=='Unable to load. Retry Play.'
   assert req[offset]['path']==r['base']+'course/'+str(p['course'])+'/'
   offset+=1
   if not p['hit']:
    assert req[offset]['path']==r['base']+'course-'+req[offset]['sha']+'.js'
    offset+=1
   x=req[offset];offset+=1
   assert x['phase']=='play' and x['course']==p['course'] and x['ver']==p['ver']
   if kind=='prune':assert x['status']==404
   else:assert x['status']==200 and x['path']==r['base']+'cues-'+x['sha']+'.bin'
   if kind in ('retain','prune') and i<2:assert x['ver']!=x['active']
  assert offset==len(req)
 assert len(same['shared'])==len(same['baked'])==1
 for m,t in times.items():print(file,m,len(t),min(t),max(t))
 return rows
a=check('raw/run1.json')
assert a==check('raw/run2.json')
if len(sys.argv)>1:assert a==check(sys.argv[1])
print('All non-timing traces agree, including expected failures.')
