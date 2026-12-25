"""Offline regression. Predictions describe this fixture matrix only."""
import json,sys
from pathlib import Path as P
from collections import Counter
if not __debug__: raise RuntimeError("enable assertions")
root=P(sys.argv[1])
boxes=json.load(open(sys.argv[2]))
assert set(boxes)==set(x.stem for x in root.glob('*.json')) and len(boxes)==13
modes=['fffile','ffpipe','gstfile','gstqueue','gstpipe']
counts=Counter()
def hashes(a):return [p[-1] for p in a]
def hits(ns,t,rate):return abs(ns*rate-t*10**9)<=2*rate
data={d:json.load(open(root/(d+'.json'))) for d in boxes}
for a,b in [('zero','avoid'),('low2','signed'),('high2','fixed8'),('control','low0')]:
 assert hashes(data[a]['full']['fffile'])==hashes(data[b]['full']['fffile'])
print('fixture | min CTO | FF delta ticks | queue full/isolated disagreements | model origin | action')
for name,seg in boxes.items():
 rec=data[name]
 x=seg[0]
 rate=x['ts']
 minimum=min(x['offsets'])
 delta=max(0,-minimum)
 assert all(min(s['offsets'])==minimum and s['ts']==rate for s in seg)
 origin=int(x['pts'][0])
 allhash=hashes(rec['full']['fffile'])
 mismatch=0
 for key,ids in [('first',[0]),('middle',[1]),('last',[2]),('full',[0,1,2])]:
  row=rec[key]
  ticks=[int(seg[j]['base'])+i*seg[j]['duration']+v+seg[j]['shift'] for j in ids for i,v in enumerate(seg[j]['offsets'])]
  ref=allhash[30*ids[0]:30*(ids[-1]+1)]
  assert len(ref)==len(ticks)==30*len(ids)
  for mode in modes:
   assert ref==hashes(row[mode]),(name,key,mode)
   for i,(t,p) in enumerate(zip(ticks,row[mode])):
    counts['packet observations']+=1
    if mode.startswith('ff'):
     assert p[0]==t+delta,(name,key,mode,i,p[0],t,delta)
     counts['FF exact predicted']+=1
    else:
     extra=delta if mode!='gstfile' and key in ('first','full') else 0
     assert hits(p[3],t+extra,rate),(name,key,mode,i,p[3],t,extra)
     counts['GStreamer within 2 ns of observed rule']+=1
     if mode=='gstqueue' and key!='full':
      diff=rec['full'][mode][30*ids[0]+i][3]-p[3]
      assert hits(diff,delta-extra,rate)
      mismatch+=abs(diff)>2
      counts['queue pairs']+=1
      counts['queue different']+=abs(diff)>2
      counts['negative CTO queue pairs' if delta else 'nonnegative CTO queue pairs']+=1
 result='withhold across readers' if delta else 'origin differs from zero' if origin else 'candidate for player test'
 counts[result]+=1
 print(name,minimum,delta,mismatch,origin,result,sep=' | ')
print(dict(counts))
