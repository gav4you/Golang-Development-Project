from pathlib import Path as P
from collections import Counter
from statistics import median
import sys,json
if not __debug__:raise RuntimeError('enable checks')
names='base checked name-slice check-slice name-old check-old name-order check-order stale-pair first-unchecked first-checked'.split()
def audit(f):
 meta,*rows=map(json.loads,P(f).read_text().splitlines())
 assert meta['idle']==30000 and len(rows)==44
 assert Counter((r['name'],r['round'],r['prefix'])for r in rows)==Counter((n,i,p)for n in names for i in (1,2) for p in ('/','/repo/'))
 assert sum(len(r['logs'])for r in rows)==116
 stable=[]
 for r in rows:
  n=r['name'];b=r['blocked'];events=r['events'];logs=r['logs']
  assert b==(n.startswith('check-') or n=='first-checked') and r['waited']>=30000
  assert [(x['phase'],x['role'])for x in logs]==[('open','html'),('open','script')]+([]if b else [('first','cue')])
  assert all(x['method']=='GET' and x['url'].startswith(r['prefix']) for x in logs)
  assert logs[1]['sha']==meta['inputs']['correct' if n in ('base','checked') else 'slice' if n.startswith('first-')or n=='stale-pair' else n.split('-')[1]]
  if b:assert not events and not r['writes'] and not r['registrations'] and not r['times'] and 'integrity' in r['error']
  else:
   assert len(events)==3 and r['writes']==1 and len(r['times'])==2
   assert ([x['hash'] for x in events]==meta['native'])==(n!='name-order')
   assert (not r['registrations'])==(n in ('name-slice','stale-pair','first-unchecked'))
   assert ('visit' in r['api'])==(n in ('name-slice','stale-pair','first-unchecked','name-old'))
   assert logs[-1]['gzip']==3231
  if n in ('base','checked'):assert sum(x['gzip'] for x in logs[:2])==(18338 if n=='base' else 18440)
  stable.append({**{k:v for k,v in r.items() if k not in ('times','events','waited','logs')},'logs':[{k:v for k,v in x.items() if k!='ms'} for x in logs],'events':[x['hash'] for x in events]})
 print(f,'44 sessions, 116 GETs, zero idle or repeat requests, 16 blocked, 28 executed')
 for n in ['base','checked']:
  a=[r['times'][0] for r in rows if r['name']==n]
  print(n,'first Play (ms) min / median / max',min(a),round(median(a),3),max(a))
 return stable
a=audit('raw/network.jsonl')
for f in sys.argv[1:]:assert a==audit(f)
