import json,hashlib,sys
from pathlib import Path
def read(file):return json.loads(Path(file).read_bytes())
def strip(obj):
    if isinstance(obj,dict):return {k:strip(v) for k,v in obj.items() if k not in ('pending','high','node','undici')}
    if isinstance(obj,list):return list(map(strip,obj))
    return obj
assert strip(read('response.json'))==strip(read('reference23.json'))
assert read('client.json')['final']=={'total':14,'effects':2,'receipts':1}
assert read('api.json')['passed']==read('extra.json')['passed']==12
for f in sys.argv[1:] or ['trial1.json','trial2.json','trial3.json']:
    r=read(f)
    assert [(e['which'],e['blocked']) for e in r['edits']]==[('legacy',False),('queued',False),('queued',True),('snapshot',False),('snapshot',True)]
    for e in r['edits']:
        wrong=e['which']=='queued'
        assert e['expected']==7 and e['before']==e['after']=={'effects':1,'total':99 if wrong else 7,'receipts':1}
        assert e['retry']==({'status':409} if wrong else {'status':200,'total':7})
    assert len(r['echo'])==16
    counts={}
    for e in r['echo']:
        wire=json.loads(e['wire'])
        assert wire['id']=='9007199254740993' and wire['label']=='שלום'
        assert wire['change']=={'url':{'add':7},'nested':{'add':7},'class':7,'bytes':{'type':'Buffer','data':[7,8,9]}}[e['kind']]
        exact=e['path']=='/edit' and e['wire']==e['payload']
        assert e['exact']==exact
        counts[e['strategy']]=counts.get(e['strategy'],0)+int(exact)
    assert counts==dict(queued=0,shallow=1,clone=2,snapshot=4)
    b=r['bounded']
    assert b['received']==['/one','/two']
    assert b['stats']['clean'] and b['stats']['pending']==0 and b['stats']['high']==2*len('{"text":"שלום🚀"}'.encode())==46
    print(f,counts,'database outcomes and byte accounting verified')
