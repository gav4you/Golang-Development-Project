"""Score raw observations and require source calibration before interpreting a timeline."""
from pathlib import Path as P
import json,sys
if not __debug__:raise RuntimeError('assertions required')
root=P(sys.argv[1])
read=lambda name: json.loads((root/name).read_text())
reports=[read('final/'+x+'.json') for x in ('tone','noise','mix')]
assert all(len(x['cuts'])==8 for x in reports)
cuts=[(x['rate'],j)for x in reports for j in x['cuts']]
print('Extra media bytes relative to the no-history microfragment')
for h in ['1','2','4']:
 v=[j['cases'][h]['bytes']-j['cases']['0']['bytes'] for _,j in cuts]
 print(h,min(v),max(v))
print('Whole preceding fragments',min(j['previousBytes'] for _,j in cuts),max(j['previousBytes'] for _,j in cuts))
print('Compressed ordinal contains target',sum(j['ordinalStart']<=j['sample']<j['ordinalStart']+1024 for _,j in cuts))
for dec in ['ff','gst']:
 late=[1000*(j['cases']['ordinal'][dec]['start']-j['sample'])/rate for rate,j in cuts]
 print(dec,'ordinal start late (ms)',round(min(late),5),round(max(late),5))
 for h in ['ordinal','0','1','2','4','previous','wrong']:
  windows=[j['cases'][h][dec]['windows'] for _,j in cuts]
  miss=sum(None in w for w in windows)
  fail=sum(any(s and s[0]>.01 for s in w) for w in windows)
  exact=sum(all(s and s[2]==0 for s in w) for w in windows)
  print(dec,h,'missing',miss,'over 1%',fail,'all exact',exact)
  if h in ['ordinal','0']:assert miss==24
  if h=='1':assert (miss,fail)==(0,2 if dec=='ff' else 1)
m=read('markers/markers.json')
assert set(m)=={'0','-40','40','60','80','missing'}
def calibrated(dec):
 for name,r in m.items():
  expected=r['scores']['source'];actual=r['scores'][dec]
  if len(actual)!=5:return False
  for (x,_),(y,_) in zip(expected,actual):
   if x is None or y is None:
    if x!=y:return False
   elif abs(x-y)>96:return False
  if r['verdicts']['source']!=r['verdicts'][dec]:return False
 return True
for dec in ['source','ff','gst','direct','queue']:
 passed=calibrated(dec)
 assert passed==(dec in ['source','ff'])
 print(dec,'within 2 ms on these calibration cases' if passed else 'WITHHOLD absolute sync scoring')
 for case,r in m.items():
  for i,(p,_) in enumerate(r['scores'][dec]):
   expected=None if case=='missing' and i==2 else (0 if case=='missing' else int(case)*48)
   assert p==(None if expected is None else expected-(0 if passed else 1024)),(case,dec,i)
  print(case,r['verdicts'][dec],r['scores'][dec][2][0])
for name in ['0','60']:
 data=read('control/'+name+'.json')
 for dec in ['gst','ff']:
  assert all(v[0]-u[0]==1024 for u,v in zip(data['intact'][dec][2],data['noedit'][dec][2]))
print('Both readers moved by 1024 samples when edts was hidden. Difference retained.')
