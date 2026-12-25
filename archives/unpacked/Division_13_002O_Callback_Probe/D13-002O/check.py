import json,sys,statistics,itertools
from pathlib import Path as P
from collections import Counter
if not __debug__:raise RuntimeError("assertions required")
def check(root,serial):
 f='serial.jsonl' if serial else 'network.jsonl'
 meta,*rows=map(json.loads,(root/f).read_text().splitlines())
 assert meta['node']=='v24.24.0' and meta['idle']==(0 if serial else 30000)
 arms=['exact','shared']+([] if serial else ['winner'])
 assert Counter((s['arm'],s['base'],s['start'])for s in rows)==Counter(list(itertools.product(arms,['/','/repo/'],[1,2]))*(2 if serial else 1))
 stable=[]
 for s in rows:
  arm=s['arm'];first=s['start'];vis=s['visits'];req=s['requests']
  assert [v['i'] for v in vis]==[first,3-first,first]
  assert vis[0]['waited']>=meta['idle']
  assert [v['hit']for v in vis]==[False,arm!='exact',True]
  assert all(x['visit'] in (1,2,3) for x in req)
  for v in vis:
   i=v['i'];t=v['visit'];good=(arm!='winner' or i==1)
   sub=[x for x in req if x['visit']==t]
   assert [x['phase'] for x in sub]==['open']*(1 if v['hit'] else 2)+['first']
   assert sub[0]['url']==s['base']+f'course/{i}/' and sub[-1]['gzip']==3231
   assert all(x['gzip']<x['httpResponse'] for x in sub)
   if not v['hit']:assert sub[1]['gzip']<=50000
   assert sum(x['gzip'] for x in sub[:-1])<=150000
   assert v['matches']==good and len(v['results'])==3
   assert all((e['hash']==e['expected'])==good for e in v['results'])
   assert len(v['times'])==2 and v['hooks']==['uncaughtException','beforeExit']
  stable.append([s['arm'],s['base'],s['start'],req,[v['results']for v in vis]])
 print(root,f,'visits',3*len(rows),'GETs',sum(len(s['requests'])for s in rows))
 for arm in arms:
  subset=[s for s in rows if s['arm']==arm]
  times=[v['times'][0] for s in subset for v in s['visits']]
  print(arm,'failed visits',sum(not v['matches'] for s in subset for v in s['visits']),'first Play min/median/max ms',min(times),round(statistics.median(times),3),max(times))
  for first in (1,2):
   q=next(s['requests'] for s in subset if s['start']==first)
   print(first,'openings',[sum(r['gzip'] for r in q if r['visit']==n and r['phase']=='open') for n in (1,2,3)],'through all plays',sum(r['gzip']for r in q),'HTTP responses',sum(r['httpResponse']for r in q))
 return stable
for serial in [False,True]:
 original=check(P('raw'),serial)
 for extra in sys.argv[1:]:assert check(P(extra),serial)==original
