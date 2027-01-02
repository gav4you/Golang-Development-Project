from pathlib import Path as P
import json,sys,hashlib
from fractions import Fraction as F
assert __debug__
obs,boxes=map(P,sys.argv[1:3])
data=json.loads(boxes.read_text())
frame=F(1001,30000)
report={};allids={};allpts={}
for name,segments in data.items():
 src=P('streams',name)
 assert (src/'index.m3u8').read_bytes()==P('streams/high0/index.m3u8').read_bytes()
 log=json.loads((obs/(name+'.json')).read_bytes())
 assert len(log)==len(segments)==3
 seen=[];times=[];delta=set()
 for j,(x,y) in enumerate(zip(segments,log)):
  ts=x['ts'];assert int(x['base'])*30000==j*30*1001*ts
  assert len(y['ids'])==30 and all(i is not None for i in y['ids'])
  assert F(y['stream']['time_base'])==F(1,ts)
  assert F(x['duration'],ts)==frame
  assert y['sha']==hashlib.sha256((src/'init.mp4').read_bytes()+(src/f'v{j}.m4s').read_bytes()).hexdigest()
  seen.extend(y['ids'])
  times.extend(F(f[0],ts) for f in y['frames'])
  delta.update(f[0]-int(p) for f,p in zip(y['frames'],x['pts']))
 assert all(b-a==frame for a,b in zip(times,times[1:]))
 wrong=[[i,v]for i,v in enumerate(seen)if i!=v]
 assert wrong==([[45,44]] if name in ('wrong','bad2') else [])
 assert delta==({1001} if name=='signed' else {0})
 allids[name]=seen;allpts[name]=times
 report[name]=dict(startMS=str(times[0]*1000),ptsMinusBoxTicks=sorted(delta),endpointsOK=all(seen[i]==i for i in [0,29,30,59,60,89]),wrong=wrong,editEntries=len(segments[0]['edits']),matchesOrigin=times[0]==0)
# A pair is tested at both cuts in both directions on one common clock.
cuts=[]
for a,b in [('high0','low0'),('high0','low2'),('high2','low0'),('high2','low2'),('high2','noPyramid'),('high2','clock'),('high2','movie'),('high2','shift0'),('high0','avoid'),('fixed8','fixed90'),('fixed8','fixed1'),('fixed8','wrong'),('high0','signed')]:
 for src,dst in [(a,b),(b,a)]:
  for i in [30,60]:
   diff=allpts[dst][i]-(allpts[src][i-1]+frame)
   bad=[k for k,v in enumerate(allids[src][:i]+allids[dst][i:])if k!=v]
   uncertain=any(report[t]['ptsMinusBoxTicks']!=[0] for t in (a,b))
   cuts.append(dict(src=src,dst=dst,cut=i,deltaMS=str(1000*diff),wrong=bad,verdict='hold' if uncertain else 'reject' if diff or bad else 'aligned'))
assert len(cuts)==52
print(json.dumps({'perRendition':report,'switches':cuts},indent=1))
