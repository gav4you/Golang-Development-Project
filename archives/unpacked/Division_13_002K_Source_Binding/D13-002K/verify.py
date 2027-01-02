import json,sys
from pathlib import Path as P
if not __debug__:raise RuntimeError('assertions required')
j=lambda p:json.loads(P(p).read_text())
r=P(sys.argv[1])
report={o['path']:o for o in map(json.loads,P('app/preview/downloads.jsonl').read_text().splitlines())}
want=j(r/'matrix/0/result.json')['events']
times=[]
for tag in ('c','d'):
 for path,base in [('root','/'),('repo','/repo/')]:
  q=j(r/tag/(path+'.json'))
  assert q['events']==want and q['base']==base and q['idle']>=30000
  times.append(q['taps'][0]['ms'])
  assert [a['sha'] for a in q['taps']]==want[1:] and len(q['taps'])==32
  assert [a['gzip'] for a in q['requests']]==[563,19909,3231]
  for a in q['requests']:
   assert a['url'].startswith(base)
   key=a['url'][len(base):]
   if key.endswith('/'):key+='index.html'
   assert report[key]['sha256']==a['sha256'] and report[key]['bytes']==a['bytes']
  if r!=P('raw'):
   old=j(P('raw')/tag/(path+'.json'))
   for z in [old,q]:
    z.pop('idle')
    for tap in z['taps']:tap.pop('ms')
   assert old==q
print('4 sessions, 128 completed actions, 12 GETs. First action ms:',times)
