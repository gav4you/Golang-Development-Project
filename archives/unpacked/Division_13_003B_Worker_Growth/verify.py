import sys,json,statistics
def check(path,conditional):
 data=json.load(open(path))
 assert data.get('conditional',True)==conditional and data['idle']>=30000
 rows=data['rows']
 assert len(rows)==50
 cold=[r for r in rows if r['label']=='cold']
 assert len(cold)==42 and min(r['idleMs'] for r in cold)>=30000
 print('conditional' if conditional else 'full','requests',sum(len(r['requests']) for r in rows))
 def one(b,m,n,label):
  result,=[r for r in rows if (r['base'],r['mode'],r['n'],r['c'],r['label'])==(b,m,n,1,label)]
  return result
 for b in ['/','/repo/']:
  for m in ['plain','stable','global']:
   cs=[one(b,m,n,'cold') for n in (1,100,10000)]
   assert len({r['requests'][0]['sha256'] for r in cs})==1
   assert len({r['requests'][1]['sha256'] for r in cs})==1
   assert len({r['requests'][-1]['sha256'] for r in cs})==1
   if m!='global':assert len({r['openGzip'] for r in cs})==1
   if m!='plain':
    e=one(b,m,10000,'edit')
    assert len(e['hits'])==2 and e['firstGzip']==0
    assert (e['requests'][-1]['sha256']==cs[-1]['requests'][2]['sha256'])==(m=='stable')
    assert e['requests'][-1]['status']==(304 if conditional and m=='stable' else 200)
   if b=='/':print(m,[r['openGzip'] for r in cs], 'edit',e['openGzip'] if m!='plain' else '-')
 for m in ('plain','stable','global'):
  samples=[r for r in cold if r['mode']==m]
  assert {(r['base'],r['n'],r['c']) for r in samples}=={(b,n,c) for b in ['/','/repo/'] for n in (1,100,10000) for c in (1,(n+1)//2,n)}
  for r in samples:
   assert (r['jsGzip']>50000)==(m=='global' and r['n']==10000)
   assert (r['openGzip']>150000)==(m=='global' and r['n']==10000)
   assert [q['phase'] for q in r['requests']]==['open']*(2+(m!='plain'))+['first']
   assert r['requests'][-1]['path'].startswith(r['base']+'action-')
   assert r['openGzip']==sum(q['gzip'] for q in r['requests'][:-1])
  print(m,'cold maxima open,JS,Play',*[max(r[f] for r in samples) for f in ['openGzip','jsGzip','firstGzip']],'median synthetic tap ms',round(statistics.median(r['firstMs'] for r in samples),2))
 return [{k:v for k,v in r.items() if not k.endswith('Ms')} for r in rows]
for path,ref,conditional in zip(sys.argv[1:],['trace.json','full.json'],[True,False]):
 result=check(path,conditional)
 if ref!=path:assert result==check(ref,conditional)
