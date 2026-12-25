import sys,json,statistics
from collections import Counter
from pathlib import Path
if not __debug__:raise RuntimeError("run without -O")
def check(path):
 meta,*rows=map(json.loads,Path(path).read_text().splitlines())
 assert [a[0] for a in meta["inputs"]]==[262144,3208,3208]
 expected=dict(shared=1,socket80=1,sharedCancel=1,split=0,oldIgnored=1,oldCanceled=0,otherLive=1,queue80=1,agentBurst=13,gateBurst=0,gateRecovery=0,gateExpiry=0)
 assert Counter((r["name"],r["rep"]) for r in rows)==Counter((n,i) for n in expected for i in range(5))
 for r in rows:
  n=r['name'];ev=r['events'];b=r['before']
  good=n in ('split','oldCanceled','gateRecovery')
  expired=n in ('queue80','gateExpiry')
  late=n in ('shared','socket80','oldIgnored')
  burst=n in ('agentBurst','gateBurst','gateRecovery')
  assert r['status'].split(':')[0]==('shown' if good else 'Error' if expired else 'TimeoutError')
  assert not expired or r['status']=='Error:status'
  assert r['paint']==([2] if good else []) and (not (good or expired) or r['ms']<350)
  assert r['previous']==('AbortError' if n.startswith('old') else 'liveOK') if 'previous' in r else n in ('shared','socket80','sharedCancel','split')
  assert b['bulkStarts']==(2 if n in ('shared','socket80','sharedCancel') else 1)
  assert b['newStarts']==good and r['late']==late and r['stray']==0
  assert b['pendingCueAgent']==expected[n] and b['gate']==0
  assert b['client']['cue']['clean'] and not b['client']['cue']['queued'] and b['client']['json']['active']==2
  def ix(tag,p=None):return [i for i,e in enumerate(ev) if e[1]==tag and (not p or e[2]==p)]
  release,=ix('release')
  settled,=ix('settled')
  assert ix('tap')[0]<ix('proxy','/new')[0]<settled<release
  assert len(ix('origin','/new'))==int(good or late)
  if late:assert ix('disconnect','/new')[0]<release<ix('origin','/new')[0]
  if good:assert ix('origin','/new')[0]<settled
  assert not ix('socketTimeout') and len(ix('expire'))==int(expired)
  if expired:assert ix('expire')[0]<settled
  if n.startswith('old'):assert len(ix('disconnect','/old'))==1
  if n=='oldCanceled':assert ix('cancel','/old')[0]<ix('origin','/new')[0]
  if n=='gateRecovery':assert ix('reject','/q99')[0]<ix('releaseOld')[0]<ix('submit','/new')[0]
  if burst:
   for j in range(12):
    p='/q'+str(j)
    assert ix('proxy',p)[0]<ix('cancel',p)[0]<ix('tap')[0] and not ix('origin',p)
    assert len(ix('submit',p))==int(n=='agentBurst')
  for p in ['/b1','/b2']:assert len(ix('origin',p))==1
  assert len(ix('submit'))==len(ix('upstreamClose'))
 print(path,meta['node'],len(rows),'rows verified')
 print('case            outcome       median_ms  late_total pending_before_release')
 for n in expected:
  subset=[r for r in rows if r['name']==n]
  print(f"{n:15} {subset[0]['status'].split(':')[0]:12} {statistics.median(r['ms'] for r in subset):9.2f} {sum(r['late'] for r in subset):11} {expected[n]:22}")
for f in sys.argv[1:] or ['observed.jsonl']: check(f)
