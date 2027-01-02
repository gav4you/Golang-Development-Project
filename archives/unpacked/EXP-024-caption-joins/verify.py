"""Check actual PES clock bytes and FFprobe-demuxed subtitle packets independently."""
import json,subprocess as sp,hashlib,sys,re
from pathlib import Path
from collections import Counter
if not __debug__:raise RuntimeError('Run without optimization')
mod=2**33
def signed(value):return (value+mod//2)%mod-mod//2
def video_ts(p):
    raw=p.read_bytes()
    assert len(raw)%188==0
    for off in range(0,len(raw),188):
        t=raw[off:off+188]
        assert t[0]==71
        if not (t[1]&64 and t[3]&16): continue
        start=5+t[4] if t[3]&32 else 4
        b=t[start:]
        if b[:3]!=b'\0\0\1' or not 224<=b[3]<=239:continue
        assert b[7]&128
        a,h,c,l,e=b[9:14]
        assert a&c&e&1
        yield ((a>>1)&7)<<30 | h<<22 | (c>>1)<<15 | l<<7 | (e>>1)
def sha(s):return 'SHA256:'+hashlib.sha256(s.encode()).hexdigest()
def vtt(path):
    header=path.read_text().split('\n\n')[0]
    assert header.startswith('WEBVTT')
    match=re.search(r'X-TIMESTAMP-MAP=LOCAL:(\d+):(\d+):(\d+)\.(\d+),MPEGTS:(\d+)',header)
    local=clock=0
    if match:
        h,m,s,ms,clock=map(int,match.groups())
        local=((h*60+m)*60+s)*1000+ms
        assert 0<=clock<mod
    data=json.loads(sp.check_output(['ffprobe','-v','error','-show_packets','-show_data_hash','sha256','-of','json',path]))
    # Deliberately narrow grammar, each source block must survive demux.
    blocks=path.read_text().strip().split('\n\n')[1:]
    raw_ids=[block.splitlines()[0] for block in blocks]
    assert len(raw_ids)==len(set(raw_ids))==len(data['packets']), 'raw ID or multiplicity'
    found={}
    for x in data['packets']:
        key=ids[x['side_data_list'][0]['data_hash']]
        assert key not in found and x['data_hash']==labels[key]
        found[key]=(x['pts'],x['pts']+x['duration'])
    assert set(raw_ids)==set(found)
    return found,local,clock,bool(match)
def ms(t):
    return sum(int(v)*factor for v,factor in zip(re.split(r'[:.]',t),[3600000,60000,1000,1]))
labels={};ids={};original={}
for block in Path('cues.vtt').read_text().strip().split('\n\n')[1:]:
    k,interval,label=block.splitlines()
    ids[sha(k)]=k;labels[k]=sha(label)
    original[k]=tuple(map(ms,interval.split(' --> ')))
assert vtt(Path('cues.vtt'))[0]==original
assert [original[f'tone{i}'][0] for i in range(1,4)]==[500,1500,2500]
def active(values,t):return {k for k,(a,b) in values.items() if a<=t<b}
def evaluate(d):
    segs=[];total=Counter();elapsed=0;carry={};epoch=None
    for i,path in enumerate(sorted(d.glob('main*.ts'))):
        pts=list(video_ts(path))
        assert len(pts) in (30,60) and all(signed(b-a)==3000 for a,b in zip(pts,pts[1:]))
        if epoch is None:epoch=pts[0]
        assert (pts[0]-epoch)%mod==elapsed*90
        end=elapsed+len(pts)*1000//30
        expected=set().union(*(active(original,t) for t in range(elapsed,end)))
        result={'segment':i,'startMs':elapsed,'endMs':end,'firstPTS':pts[0],'frames':len(pts),'expected':sorted(expected)}
        for mode in ('main','fixed'):
            cues,local,clock,explicit=vtt(d/f'{mode}{i}.vtt')
            mapped={k:tuple(signed(clock+(t-local)*90-epoch) for t in pair) for k,pair in cues.items()}
            errors={k:[v-90*t for v,t in zip(mapped[k],original[k])] for k in cues}
            report={'mapPresent':explicit,'clock':clock,'localMs':local,'missing':sorted(expected-set(cues)),'extra':sorted(set(cues)-expected),'offsetTicks':errors}
            result[mode]=report
            if mode=='fixed':
                assert explicit and local==elapsed and clock==pts[0] and cues=={k:original[k] for k in expected}
                assert not any(any(v) for v in errors.values())
                total['fixedCopies']+=len(cues)
                continue
            carry.update(cues)
            total['rawCopies']+=len(cues);total['missing']+=len(expected-set(cues))
            for t in range(elapsed,end):
                exp=active(original,t)
                modes={'raw':active(mapped,t*90),'clockOnly':active({k:original[k] for k in cues},t),
                       'continuousWithClock':active({k:original[k] for k in carry},t)}
                for name,got in modes.items():
                    total[name+'MismatchMs']+=int(exp!=got)
        for t in range(elapsed,end):total['fixedMismatchMs']+=int(active(original,t)!=active(mapped,90*t))
        segs.append(result);elapsed=end
    assert elapsed==3000 and total['fixedMismatchMs']==0
    assert total['continuousWithClockMismatchMs']==0 and total['clockOnlyMismatchMs']>0
    return {'segments':segs,'counts':dict(total)}
if __name__=='__main__':
    root=Path(sys.argv[1])
    reports={name:evaluate(root/name) for name in ('default','zero','wrap','two')}
    assert [s['firstPTS'] for s in reports['wrap']['segments']]==[mod-90000,0,90000]
    assert sum(r['counts']['missing'] for r in reports.values())==14
    print(json.dumps(reports,ensure_ascii=False,indent=2))
