import csv,json,math,sys,statistics as st
from pathlib import Path
out=Path(sys.argv[1])
def p95(a):return round(sorted(a)[math.ceil(.95*len(a))-1],3)
def gaps(times):
 return [b-a for a,b in zip(times,times[1:])]
def score(p):
 d=json.loads(p.read_text());mode=d['mode'];t=d['dur'];assert t==4000
 read=sorted([r for r in d['events'] if r['type']=='read'],key=lambda r:r['k'])
 draw=sorted([r for r in d['events'] if r['type']=='draw'],key=lambda r:r['k'])
 assert [r['k'] for r in read]==list(range(40)) and len(d['arrivals'])==40
 arrivals={int(x['key']):x['at'] for x in d['arrivals']}
 for r in read:
  assert r['due']==r['k']*100+25 and r['due']<=r['dispatch']<=arrivals[r['k']]<=r['end']
 launch=sorted(x['dispatch'] for x in read)
 start=[x['dispatch']-x['due'] for x in read]
 bins=[sum(i*100<=v<(i+1)*100 for v in launch) for i in range(40)]
 row=dict(trial=int(p.name[0]),mode=mode,reads=len(read),inWindow=sum(bins),serverInWindow=sum(v<t for v in arrivals.values()),doneInWindow=sum(x['end']<t for x in read),missingSlots=sum(v>=100 for v in start),emptyBins=bins.count(0),maxPerBin=max(bins),maxLaunchGap=round(max(gaps(launch)),3),maxArrivalGap=round(max(gaps(sorted(arrivals.values()))),3),launchP95=p95(start),callP95=p95([x['end']-x['dispatch'] for x in read]),dueToResultP95=p95([x['end']-x['due'] for x in read]),drain=round(max(0,max(x['end'] for x in read)-t),3))
 f=d['frames'];assert bool(f)==bool(draw)==(mode!='isolated')
 if f:
  assert [r['k'] for r in draw]==list(range(16)) and all(r['due']==250*r['k'] and r['due']<=r['dispatch']<=r['end'] for r in draw)
  assert [x['index'] for x in f]==list(range(len(f)))
  log=p.with_suffix('.log').read_text();assert 'llvmpipe' in log and 'pose=15 size=3840x2160 triangles=2097152' in log
  assert f[0]['at']<0 and f[-1]['at']>t
  obs=[x['at'] for x in f if 0<=x['at']<t]
  gap=max(gaps([0]+obs+[t]))
  row.update(draws=len(draw),drawEndInWindow=sum(x['end']<t for x in draw),drawP95=p95([x['end']-x['dispatch'] for x in draw]),videoFrames=len(obs),maxVideoGap=round(gap,3),ptsStepErrors=sum(v!=512 for v in gaps([x['pts'] for x in f])),videoFlag=gap>250)
  assert d['layout']==p.stem.split('-')[1] and mode=='split'
  times=[x['end']-x['dispatch'] for x in draw]
  row.update(layout=d['layout'],medianDraw=round(st.median(times),3),medianExcludingReadback=round(st.median(times[:-1]),3),missPeriod=sum(x['end']>x['due']+250 for x in draw),drawDrain=round(max(0,max(x['end'] for x in draw)-t),3),peakMiB=round(d['usage']['maxRSS']/1024,3),endMiB=round(d['rss']/1048576,3))
 return row
rows=[score(p) for p in sorted(out.glob('[123]-*.json'))]
assert sorted((r['trial'],r['layout']) for r in rows)==[(t,m) for t in [1,2,3] for m in ['list','proc','row']]
with (out/'summary.csv').open('w') as h:
 w=csv.DictWriter(h,fieldnames=list(dict.fromkeys(k for r in rows for k in r)));w.writeheader();w.writerows(rows)
print((out/'summary.csv').read_text())
