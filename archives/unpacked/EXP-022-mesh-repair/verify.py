"""Independent byte reconstruction. Python standard library only."""
import hashlib,json,sys,functools
from pathlib import Path
T=262144
N=json.loads(Path('scene.json').read_text())['position_bytes']
assert N==12607500
def sha(buf):return hashlib.sha256(buf).hexdigest()
def offsets(pattern):
    pages={'overflow':130,'allX':65}.get(pattern,64)
    for j in range(pages):
        base=(j%2+2*(j//128))*T+(j//2%64)*4096
        if pattern in ('edges','overflow'):
            yield base
            yield base+4095
        elif pattern in ('x','allX'):
            for word in range(base,base+4096,4):
                if word%12==0:
                    yield from range(word,word+(4 if pattern=='allX' else 1))
        else:
            holes={1+29*h for h in range(1024-int(pattern))}
            for k in range(1024):
                if k not in holes:yield base+4*k
@functools.cache
def reference(pattern,scene,success):
    data=bytearray([11 if scene=='A' else 71])*N
    if pattern=='exhaust':return [],(0,sha(data))
    rev=int(scene=='A')
    if rev:data[0]=34
    order=list(offsets(pattern));width=len(order)
    assert len(set(order))==width
    turns=49 if success else 98
    # Accumulate coefficients of v' = 3*v + initialRevision + withinTurnIndex + turn*width.
    m,b,c=1,0,0
    for turn in range(turns):
        m,b,c=3*m%256,(3*b+1)%256,(3*c+turn*width)%256
    for rank,pos in enumerate(order,1):
        data[pos]=(m*data[pos]+b*(rev+rank)+c)%256
    rev+=turns*width
    cuts=[]
    if success:
        cuts.append((rev,sha(data)))
        last=48*T+(rev*31)%4096
        rev+=1
        data[last]=(data[last]*3+rev)%256
        cuts.append((rev,sha(data)))
    return cuts,(rev,sha(data))
expected={'edges/one':262656,'edges/two':1536,'x/one':262140,'x/two':262140,'x/adaptive':96084,'allX/one':266232,'allX/two':266232,'allX/adaptive':100176,'990/adaptive':262144,'991/adaptive':262400,'overflow/adaptive':272400,'overflow/wide':11280,'exhaust':None}
paths=sys.argv[1:] or ['trial1.json','trial2.json','trial3.json']
for path in paths:
    rec=json.loads(Path(path).read_text())
    assert rec['size']==N and rec['count']==49
    assert [r['mode'] for r in rec['trials']]==list(expected)
    count=refused=0
    for r in rec['trials']:
        mode=r['mode'];pattern=mode.split('/')[0];need=expected[mode]
        success=need is not None and need<=T
        assert 0<r['totalMs']<=5000
        assert r['capacity']==r['peakInFlight']==2*T
        assert r['lost']==(T if need else 2*T)
        assert sorted(r['pauses'])==([['A',T//2]] if need else [['A',T//2],['B',T//2]])
        assert r['sent']==(103 if success else 197 if need else 2)
        assert r['refused']==(407 if success else 783 if need else 2)
        refused+=r['refused']
        if need:
            assert sorted((p['scene'],p['bytes']) for p in r['plans'])==[('A',need),('B',need)]
        else:assert r['fallback']=='pool exhausted'
        assert len(r['commits'])==len(r['packs'])==(4 if success else 0)
        assert sorted(s['name'] for s in r['scenes'])==['A','B']
        for s in r['scenes']:
            name=s['name']
            cuts,source=reference(pattern,name,success)
            assert (s['revision'],s['source'])==source
            got=[c for c in r['commits'] if c['scene']==name]
            assert [(c['revision'],c['actual']) for c in got]==cuts
            assert all(c['actual']==c['reference'] and c['exact'] for c in got)
            count+=len(got)
            if success:
                assert s['turns']==51 and not s['remaining'] and not s.get('fallback')
                assert [p[2] for p in r['packs'] if p[0]==name]==[need,12]
            elif need:
                assert s['turns']==98 and s['fallback']=='rewrite limit' and s['remaining']
    print(path,rec['engine'],'exact cuts',count,'source checks',2*len(expected),'rejected metadata probes',refused)
