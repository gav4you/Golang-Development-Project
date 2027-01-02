import json,hashlib,sys
from pathlib import Path
def load(p):return json.loads(Path(p).read_bytes())
def digest(b):return hashlib.sha256(b).hexdigest()
unit=262144
for path in sys.argv[1:] or ['trial1.json','trial2.json','trial3.json']:
    r=load(path)
    assert r['cap']==4*unit and r['gzipBytes']<512
    assert [b['kind'] for b in r['bursts']]==['legacy','reserved','pool']
    for i,b in enumerate(r['bursts']):
        assert b['values']==[digest(str(x).encode()*(unit-2)) for x in range(8)]
        n=8 if i==0 else 4
        assert len(b['receipts'])==8//n
        for j,p in enumerate(b['receipts']):
            assert p['opened']==n*(j+1) and p['waitingForEOF']==n and p['held']==unit*n
            assert p['queued']==(4 if i==2 and j==0 else 0)
        if i<2:
            cur=peak=0
            for delta,total in b['trace']:
                cur+=delta;assert cur==total and cur>=0
                peak=max(cur,peak)
            assert cur==0 and b['peak']==peak==(n+1)*unit-1
        else:assert b['peak']==4*unit and b['trace']==[]
    first,second=r['holes']
    assert first['halfway']['queued']==1 and first['halfway']['used']==2*unit
    assert second['halfway']['queued']==0 and second['halfway']['moved']==131072
    assert first['end']['clean'] and second['end']['clean'] and r['cleanup']['clean']
    assert set(r['hits']).isdisjoint(['cancelled','expired','overflow','oversized','second-small','too-large-for-lane'])
    x,y=r['priority']
    assert x['before']['used']==3*unit and x['outcome']=='TimeoutError'
    assert y['outcome']=='ok' and y['bulk']['capacity']+y['interactive']['capacity']==4*unit
    assert r['bypass']['passed']==['quick'] and r['bypass']['end']['clean']
    print(path,'trace accounting and outcomes checked')
assert load('stress.json')['verified']==2000
for f in ['original-results.json','extra-results.json']:assert load(f)['passed']==12
