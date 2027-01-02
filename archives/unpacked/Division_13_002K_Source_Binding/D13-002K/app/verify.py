from pathlib import Path as P
import json,sys
assert __debug__
def check(path,hold=False):
 rows=json.loads(P(path).read_bytes())
 if not hold:rows=rows['rows']
 assert len(rows)==(2 if hold else 16)
 for r in rows:
  assert r.pop('idleMs')>=30000
  req=r['requests'];taps=r['taps']
  assert all(q['path'].startswith(r['base']) and q['status']==200 for q in req)
  assert not any(q['phase'] in ('idle','repeat','stillUsable','exit','release','tail') or q['phase'].endswith('Repeat') for q in req)
  for x in taps+r['outcomes']:assert x.pop('ms')>0
  assert [t['count'] for t in taps]==list(range(1,len(taps)+1))
  assert all(t['ok']==(t['p']!='staleOutput')for t in taps)
  assert len([q for q in req if q['path'].endswith('.js')])==1
  assert sum(q['gzip'] for q in req[:2])<=150000 and req[1]['gzip']<=50000
  if hold:
   assert len(req)==15 and all(q['selected'] for q in req) and len(taps)==9
   assert [q['phase']for q in req if q['fromEdit']]==['last2','last2']
   assert req[0]['sha']==req[-2]['sha'] and req[2]['sha']==req[-1]['sha']
   assert [t['a']for t in taps]==[1,10000,10000,5000,5000,10000,10000,1,1]
   continue
  mode,size=r['mode'],r['size']
  assert [q['phase'] for q in req[:6]]==['open','open','cold','select','select','newVisit']
  assert len([q for q in req if not q['selected']])==int(mode=='catalog' and size>1)
  if mode=='observe':assert [q['gzip']for q in req[:6]]==[563,19909,3231,79,563,3231]
  if mode=='catalog':assert req[3]['gzip']=={1:79,100:3742,10000:390923}[size]
  if size!=1:
   assert len(req)==6 and len(taps)==4
   continue
  assert len(taps)==9 and r['aborted']
  assert len(req)==dict(catalog=34,route=35,commit=33,observe=32)[mode]
  out={o['p']:o['verdict']for o in r['outcomes']}
  assert all(out[k]=='committed' for k in ('select','unseen','repair','rollback','supersede','again','renew'))
  assert out['slow']=='obsolete' and out['torn']=='mismatch' and out['expired']=='expired'
  assert out['afterTorn']==('regression' if mode=='observe' else 'committed')
  guarded=mode in ['observe','commit']
  for key,status in [('older','regression'),('cross','expired'),('conflict','conflict')]:
   assert out[key]==(status if guarded else 'committed')
  if mode!='catalog':assert out['malformed']=='record too large'
  if mode=='observe':
   assert [v['phase']for v in r['visits']]==['select','unseen','repair','rollback','supersede','again','renew']
   assert not any(q['phase'] in ('afterTorn','older','conflict','expired','slow') and q['path'].endswith('/') for q in req)
 return rows
assert check('raw/a.json')==check('raw/b.json')
if len(sys.argv)>1:assert check(sys.argv[1])==check('raw/a.json')
if len(sys.argv)>2:assert check(sys.argv[2],True)==check('raw/hold.json',True)
print('Reproduced the positive and negative controls.')
