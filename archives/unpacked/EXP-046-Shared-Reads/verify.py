import sys,json,itertools
from collections import Counter
from pathlib import Path
if not __debug__: raise RuntimeError("assertions required")
modes='single direct race owners'.split()
cases='normal leader follower both retry deadline revision damage'.split()
hits=dict(single=[2,2,1,1,2,1,2,3],direct=[1,1,1,1,1,1,2,2],race=[1,1,1,1,1,1,2,2],owners=[1,1,1,1,2,1,2,2])
def audit(path):
 meta,*rows=map(json.loads,Path(path).read_text().splitlines())
 assert meta['package']=='11.5.1' and meta['node']=='v24.24.0'
 assert Counter((r['source'],r['rep'],r['mode'],r['scenario']) for r in rows)==Counter(itertools.product(['.','./raw'],range(3),modes,cases))
 for r in rows:
  s,m=r['scenario'],r['mode']
  x,y='AbortError','TimeoutError'
  want={'normal':['ok','ok'],'leader':[x,'ok'],'follower':['ok',x],'both':[x,x],'retry':[x,x,'ok'],'deadline':['ok',y],'revision':['ok','digest'],'damage':['digest','ok' if m=='single' else 'digest','ok']}[s]
  observed=dict(leader=[x,x],follower=['ok','ok'],deadline=['ok','ok'],retry=[x,x,x]).get(s,want) if m=='direct' else want
  assert r['out']==dict(zip('ABC',observed)) and r['match']==(want==observed)
  assert r['hits']==hits[m][cases.index(s)]
  ev=r['events']
  def ix(k):return [i for i,e in enumerate(ev) if e[1]==k]
  assert len(ix('GET'))==r['hits'] and len(ix('settle'))==len(want)
  assert ix('GET')[0]<ix('join')[1]<ix('release')[0]
  if s=='both':
   assert r['before']['closed']==(m!='race')
   assert r['before']['stats']['active']==int(m=='race')
   assert r['before']['out']==dict(A=x,B=x)
  if m=='owners' and s in ('leader','follower','deadline','retry'):
   assert r['before']['out']=={k:v for k,v in r['out'].items() if v!='ok'}
  if m=='owners' and s=='retry':
   assert ix('cancel')[-1]<ix('join')[-1]<ix('GET')[-1]
 print(path,len(rows),'trials',sum(r['hits'] for r in rows),'GETs')
 for m in modes:
  g=[r for r in rows if r['mode']==m]
  print(m,'terminal disagreements',sum(not r['match'] for r in g),'both gone but still active',sum(r['scenario']=='both' and r['before']['stats']['active'] for r in g))
for x in sys.argv[1:] or ['raw/network.jsonl']: audit(x)
assert json.load(open('raw/kit.txt'))['passed']==12
st=json.load(open('raw/schedules.json'))
assert sum(st['counts'].values())==414 and st['rows']==dict(correct=['new',2,True],mutants=['retired',3,False])
