import json,sys,statistics
from pathlib import Path as P
if not __debug__:raise RuntimeError()
root=P(sys.argv[1])
expected,changed=map(json.loads,(root/'extended.jsonl').read_text().splitlines())
assert changed['events'][:-1]==expected['events'][:-1] and changed['events'][-1]!=expected['events'][-1]
observed={}
def fixed(j):
 j.pop('idle')
 for row in j['taps']:row.pop('ms')
 return j
for batch in ['first','second','serial']:
 files=list((root/batch).glob('*.json'))
 assert len(files)==(16 if batch=='serial' else 8)
 for p in sorted(files):
  mode,path,*_=p.stem.split('-')
  v=json.loads(p.read_text())
  assert v['base']==('/repo/' if path=='repo' else '/')
  if batch!='serial':assert v['idle']>=30000
  assert v['clean']==expected['events'] and len(v['taps'])==33
  assert [q['phase']for q in v['requests']]==['open','open','first','cancel','corrupt','retry']
  assert ('visit' in v['api'])==(mode!='page')
  requests=v['requests']
  assert requests[2]['sha256']==requests[3]['sha256']==requests[5]['sha256']!=requests[4]['sha256']
  assert all(t['gzip']==3231 for t in requests[2:])
  report={t['path']:t for t in map(json.loads,P('preview',mode,'downloads.jsonl').read_text().splitlines())}
  for t in requests:
   k=t['url'][len(v['base']):]
   if k.endswith('/'):k+='index.html'
   assert (t['sha256']==report[k]['sha256'])==(t['phase']!='corrupt')
   assert t['bytes']==report[k]['bytes']
  x=observed.setdefault(mode,dict(opening=sum(t['gzip']for t in requests[:2]),parallel=[],serial=[]))
  x['serial' if batch=='serial' else 'parallel'].append(v['taps'][0]['ms'])
  assert fixed(v)==fixed(json.loads(P('raw/first',mode+'-'+path+'.json').read_text()))
for k,r in sorted(observed.items()):
 print(k,r['opening'],[(a,len(r[a]),round(min(r[a]),3),round(statistics.median(r[a]),3),round(max(r[a]),3)) for a in ['parallel','serial']if r[a]])
assert observed['page']['opening']==18338 and observed['original']['opening']==20472
