"""Controlled VOD fixture builder. No re-encoding or network IO."""
from pathlib import Path
from decimal import Decimal
import subprocess as sp,sys,json
from fractions import Fraction
ROOT=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve()
MOD=1<<33
def stamp(ms):
    s,m=divmod(ms,1000)
    h,s=divmod(s,3600)
    return f'{h:02}:{s//60:02}:{s%60:02}.{m:03}'
def ms(t):
    h,m,s=t.split(':')
    return int(h)*3600000+int(m)*60000+int(Decimal(s)*1000)
def source():
    for block in (ROOT/'cues.vtt').read_text().strip().split('\n\n')[1:]:
        key,times,*text=block.splitlines()
        a,b=map(ms,times.split(' --> '))
        assert 0<=a<b<=3000
        yield key,a,b,block
def probe(p):
    return json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,time_base:packet=pts,duration,flags','-of','json',p]))
def build(name,secs,args):
    d=OUT/name
    d.mkdir(parents=True,exist_ok=False)
    sp.run(['ffmpeg','-nostdin','-loglevel','error','-i',ROOT/'aligned.mp4','-i',ROOT/'cues.vtt','-map','0:v','-map','0:a','-map','1:s','-c','copy',*args,'-f','hls','-hls_time',str(secs),'-hls_list_size','0','-hls_playlist_type','vod','main.m3u8'],check=True,cwd=d)
    sub=(d/'main_vtt.m3u8').read_text()
    cursor=0
    for i,line in enumerate(x for x in sub.splitlines() if x.startswith('#EXTINF:')):
        dur=Fraction(line.split(':')[1].split(',')[0])*1000
        assert dur.denominator==1
        end=cursor+int(dur)
        p=probe(d/f'main{i}.ts')
        stream=p['streams'][0]
        assert (stream['width'],stream['height'],stream['time_base'])==(7680,4320,'1/90000')
        video=p['packets']
        anchor=video[0]['pts']%MOD
        assert video[0]['flags'].startswith('K')
        assert len(video)*3000==int(dur)*90
        assert all(x['pts']%MOD==(anchor+3000*j)%MOD for j,x in enumerate(video))
        head=f'WEBVTT\nX-TIMESTAMP-MAP=LOCAL:{stamp(cursor)},MPEGTS:{anchor}'
        selected=[block for k,a,b,block in source() if a<end and b>cursor]
        (d/f'fixed{i}.vtt').write_text('\n\n'.join([head,*selected])+'\n')
        cursor=end
    assert cursor==3000
    (d/'fixed.m3u8').write_text(sub.replace('main','fixed'))
    for key,filename in [('raw','main_vtt'),('repaired','fixed')]:
        (d/f'{key}-master.m3u8').write_text(f'''#EXTM3U
#EXT-X-VERSION:3
#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="Timing probes",DEFAULT=YES,AUTOSELECT=YES,LANGUAGE="en",URI="{filename}.m3u8"
#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=7680x4320,SUBTITLES="subs"
main.m3u8
''')
p=probe(ROOT/'aligned.mp4')
assert p['packets'][0]['pts']==0
build('default',1,[])
build('zero',1,['-muxdelay','0'])
build('wrap',1,['-muxdelay','0','-output_ts_offset','95442.717689'])
build('two',2,[])
