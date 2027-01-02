from pathlib import Path
import json,sys,hashlib
if not __debug__:raise RuntimeError('enable assertions')
def read(p):return json.loads(Path(p).read_text())
def check(p):
 d=read(p)
 assert (d['node'],d['undici'],d['requests'])==('v24.24.0','7.30.4',210)
 assert len(d['matrices'])==78 and len(d['waves'])==18 and len(d['admission'])==8
 for x in d['matrices']:
  assert (x['outcome']=='ok')==(x['condition']=='valid' or (x['mode']=='prefix' and x['condition']=='extra'))
 for w in d['waves']:
  mode,extra=w['mode'],w['condition']=='extra'
  early=mode=='prefix' or (mode=='bounded' and extra)
  assert w['early']==early and w['before']['active']==(0 if early else 4)
  assert w['before']['queued']==(0 if early else 1)
  assert w['fifth']=='ok' and w['end']['clean'] and w['end']['peak']==1048576
  outcome='ok' if mode=='prefix' else ('oversize' if mode=='bounded' else 'TypeError') if extra else 'AbortError' if w['finish']=='abort' else 'ok'
  assert w['results']==[outcome]*4
  assert w['closed']==(4 if early else 0)
 for a in d['admission']:
  policy=a['policy']
  assert a['dispatched']==(4 if policy in ['pooled','occupied'] else 3)
  assert a['requested']==(policy=='isolated')
  assert a['after']=='ok' and a['results']==['ok']*4
  assert a['fifth']==('ok' if a['requested'] else 'TimeoutError')
  if policy=='isolated':
   assert a['before']['json']['active']==3 and a['before']['json']['queued']==1
   # A racing diagnostic sampled when the small operation returns.
   a['before']['json'].pop('written')
   print(p, 'gzip' if a['gzip'] else 'plain',round(a['elapsed'],2),'ms')
  a.pop('elapsed')
 return d
def churn(p):
 d=read(p)
 assert len(d)==9
 for a in d:
  n=a['count']
  if a['policy']=='fifo':
   assert a['previous']=='TimeoutError'
   assert a['outcomes'][0] in ['shown','TimeoutError']
   assert a['outcomes'][1:]==['QueueFull']*(n-1)
   assert a['hits'] in [['/old'],['/old','/1']]
   assert len(a['paints'])==int(a['outcomes'][0]=='shown')
  else:
   shown=a['policy']=='latest'
   assert a['previous']=='AbortError'
   assert a['hits']==(['/old','/'+str(n)] if shown else ['/old'])
   assert a['outcomes']==['replaced']*(n-int(shown))+['shown']*int(shown)
   assert len(a['paints'])==int(shown)
  assert a['stats']['cue']['clean']
 return [a for a in d if a['policy']!='fifo']
for i in range(1,4):
 d=check(f'raw/run{i}.json');c=churn(f'raw/churn{i}.json')
 if i==1:base=d;replace=c
 assert d==base and c==replace
if len(sys.argv)>1:
 assert check(sys.argv[1])==base and churn(sys.argv[2])==replace
print('Outcome and cleanup checks matched, including negative controls.')
