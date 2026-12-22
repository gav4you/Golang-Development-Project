from pathlib import Path as P
import json,sys,hashlib
assert __debug__
def verify(file):
 rows=json.loads(P(file).read_bytes())['rows']
 assert len(rows)==8 and {(r['base'],r['mode']) for r in rows}=={(p,m)for p in ['/','/repo/']for m in ['both','ticket','digest','abort']}
 for r in rows:
  m=r['mode']; ticket=m in ('ticket','both');digest=m in ('digest','both')
  assert r.pop('idleMs')>=r['delay']>=30000
  assert r['aborted'] and r['oldAccepted'] and r['oldAuthority']=='committed'
  assert r['repeat']==ticket and r['late']==('obsolete' if ticket else 'committed')
  assert r['stale']==('mismatch' if digest else 'committed') and r['changed']=='reload'
  assert r['recovery']==r['rollback']=='committed'
  assert r['opens']==7-ticket-digest and r['total']==6
  assert [t['ok']for t in r['taps']]==[True,True,ticket,True,True,True,False]
  assert [t['count']for t in r['taps']]==list(range(1,8))
  for t in r['taps']:assert t.pop('ms')>0
  phases=['open','open','cold','slow','intervening','return','first']+([] if ticket else ['repeat'])+['stale','retry','recovered','rollback','restored','otherCode','stalePin','stalePinTap']
  assert [q['phase']for q in r['requests']]==phases
  assert all(q['status']==200 and q['selected'] and q['path'].startswith(r['base'])for q in r['requests'])
  assert r['requests'][1]['gzip']<=50000 and sum(z['gzip'] for z in r['requests'][:2])<=150000
  if m=='both':
   assert [x['phase']for x in r['visits']]==['intervening','return','retry','rollback','stalePin']
   assert [e['phase']for e in r['events']]==['open','cold','intervening','return','first','repeat','retry','recovered','rollback','restored','repeatAfterCode','stalePin','stalePinTap']
 return rows
files=sys.argv[1:]
assert files
ref=verify(files[0])
for f in files[1:]:assert ref==verify(f)
rows=sum([json.loads(P(p).read_bytes())['rows']for p in files],[])
print(len(rows),'sessions',sum(len(r['requests'])for r in rows),'GETs')
for m in ['abort','ticket','digest','both']:
 a=[r for r in rows if r['mode']==m]
 t=[z['ms'] for r in a for z in r['taps']if z['p'] in ('first','cold','recovered','restored')]
 print(m,'late commits',sum(not r['repeat']for r in a),'mismatched HTML commits',sum(r['stale']=='committed'for r in a),'stale pair failures',sum(r['oldAccepted']for r in a),'gzip',sum(z['gzip']for z in a[0]['requests']),'opening',sum(z['gzip']for z in a[0]['requests'][:2]),'first Play ms',len(t),round(min(t),3),round(max(t),3))
