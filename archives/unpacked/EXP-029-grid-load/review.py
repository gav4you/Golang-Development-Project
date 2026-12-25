import csv,json,statistics as st
from pathlib import Path
from itertools import permutations
pix=json.load(open('pixels.json'))
assert set(pix)=={'list','row','proc'}
for mode,poses in pix.items():
 assert [p['pose'] for p in poses]==list(range(16))
 for p,ref in zip(poses,pix['list']):
  assert p['sha256']==ref['sha256'] and p['changed']==p['coverageChanges']==p['maxDelta']==0
assert len(set(x['sha256'] for x in pix['list']))==16
orders=[]
allruns=[]
for directory,script in [('raw','run.sh'),('reverse','reverse.sh')]:
 order=Path(script).read_text().split('for order in ')[1].split(';')[0].replace("'","").split()
 rows=list(csv.DictReader(open(directory+'/summary.csv')))
 assert len(rows)==9
 for i in range(3):
  ids=order[3*i:3*i+3];orders.append(tuple(ids))
  group={r['layout']:r for r in rows if int(r['trial'])==i+1}
  assert set(group)==set(ids)
  for k,r in group.items():
   d=json.load(open(directory+'/'+str(i+1)+'-'+k+'.json'))
   draws=[x for x in d['events'] if x['type']=='draw']
   assert len(draws)==16 and len(d['arrivals'])==40
   assert abs(st.median(x['end']-x['dispatch'] for x in draws)-float(r['medianDraw']))<0.001
   assert d['version']=='v24.24.0' and d['mode']=='split'
   assert int(r['videoFrames'])>0 and r['videoFlag']=='False' and int(r['ptsStepErrors'])==0
   log=Path(directory+'/'+str(i+1)+'-'+k+'.log').read_text().splitlines()
   assert len(log)==3 and log[-1].endswith('covered=6545103')
  allruns.append(group)
assert set(orders)==set(permutations(['list','row','proc']))
def values(mode,field):return [float(g[mode][field]) for g in allruns]
for k in ['list','row','proc']:
 print(k)
 for key in ['medianDraw','drawP95','peakMiB','dueToResultP95','maxVideoGap','videoFrames','missPeriod','missingSlots','doneInWindow']:
  v=values(k,key)
  print(key,v,'median',round(st.median(v),3),'sum',round(sum(v),2))
for key in ['medianDraw','medianExcludingReadback','peakMiB']:
 print(key,'proc minus list',[round(a-b,3) for a,b in zip(values('proc',key),values('list',key))])
