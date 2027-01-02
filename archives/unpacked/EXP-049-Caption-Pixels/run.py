from pathlib import Path as P
import hashlib as h,json,re,sys,subprocess as sp,shutil,zlib,struct
import numpy as np
if not __debug__:raise RuntimeError('assertions required')
out=P(sys.argv[1]).resolve();out.mkdir()
src=P('seed/aligned.mp4').resolve()
sha=lambda x:h.sha256(x).hexdigest()
def call(*args):
 p=sp.run(args,cwd=out,stdout=sp.PIPE,stderr=sp.PIPE,timeout=45)
 if p.returncode:raise RuntimeError(p.stderr.decode()[-1600:])
 return p.stdout,p.stderr.decode()
def png(path,a):
 def chunk(tag,b):
  return struct.pack('>I',len(b))+tag+b+struct.pack('>I',zlib.crc32(tag+b))
 H,W=a.shape
 data=b''.join(b'\0'+line.tobytes() for line in a)
 path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',W,H,8,0,0,0,0))+chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))
meta=json.loads(call('ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,r_frame_rate,time_base,pix_fmt:frame=pts','-of','json',src)[0])
assert meta['streams'][0]==dict(width=7680,height=4320,pix_fmt='yuv420p',time_base='1/15360',r_frame_rate='30/1')
assert [f['pts'] for f in meta['frames']]==[512*i for i in range(90)]
blocks=P('seed/twin.vtt').read_text().strip().split('\n\n')
assert blocks[0]=='WEBVTT' and len(blocks)==3
coords={'left':(25,10),'right':(75,80)}
for name,block in zip(coords,blocks[1:]):
 x,y=coords[name]
 assert block==f'{name}\n00:00:00.100 --> 00:00:02.500 line:{y}% position:{x}% size:40% align:center\nשלום'
header='''[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Liberation Sans,40,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,1,0,8,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
cases={}
for family,words in [('twin',['שלום','שלום']),('distinct',['שלום','תודה'])]:
 for swapped in [False,True]:
  prefix=family+('-swap' if swapped else '')
  selected=blocks[1:][::-1] if swapped else blocks[1:]
  entries=[]
  for name,word,block in zip(coords,words,selected):
   line=block.splitlines()[1]
   y,x=map(int,re.search(r'line:(\d+)% position:(\d+)%',line).groups())
   entries.append((name,name+'\n'+line+'\n'+word,
    f'Dialogue: 0,0:00:00.10,0:00:02.50,Default,{name},0,0,0,,{{\\an8\\pos({x*1280//100},{y*720//100})}}{word}'))
  for suffix,subset in [('both',entries),('left',entries[:1]),('right',entries[1:])]:
   base=prefix+'-'+suffix
   (out/(base+'.vtt')).write_text('WEBVTT\n\n'+'\n\n'.join(k[1] for k in subset)+'\n')
   (out/(base+'.ass')).write_text(header+'\n'.join(k[2] for k in subset)+'\n')
   cases[base]=[x[0] for x in subset]
assert (out/'twin-both.vtt').read_text().strip()==P('seed/twin.vtt').read_text().strip()
logs={}
for k in cases:
 ss,warn=call('ffmpeg','-nostdin','-loglevel','warning','-i',k+'.vtt','-f','ass','-')
 (out/(k+'.decoded.ass')).write_bytes(ss)
 logs[k]=dict(events=ss.count(b'Dialogue:'),warnings=re.sub('0x[0-9a-f]+','ADDRESS',warn).strip())
assert logs['distinct-both']['events']==2 and logs['twin-both']['events']==1
assert (out/'twin-left.decoded.ass').read_bytes()==(out/'twin-right.decoded.ass').read_bytes()
def render(w,name):
 H=w*9//16
 vf=f'scale={w}:{H},format=yuv420p,setpts=PTS+1/TB'
 if name:vf+=',subtitles='+name
 pixels,log=call('ffmpeg','-nostdin','-loglevel','info','-threads','1','-ss','1','-i',src,'-filter_threads','1','-an','-vf',vf+',extractplanes=y','-frames:v','1','-threads:v','1','-f','rawvideo','-')
 if name and 'fontselect:' not in log:raise RuntimeError(log[-1200:])
 if name and w==320:
  logs[name]=[l.split('] ',1)[1] for l in log.splitlines() if any(t in l for t in ['libass source','fontselect:','Shaper:'])]
 return np.frombuffer(pixels,dtype='uint8').reshape(H,w)
def measure(mask):
 H,W=mask.shape
 y,x=np.nonzero(mask)
 if not len(x):return {'pixels':0,'zone':'none'}
 # A broad authored region, deliberately independent of font metrics.
 box=list(map(int,[x.min(),y.min(),x.max()+1,y.max()+1]))
 zone='elsewhere'
 for name,(cx,top) in coords.items():
  if box[0]>=(cx-20)*W/100-1 and box[2]<=(cx+20)*W/100+1 and box[1]>=top*H/100-1 and box[3]<=(top+15)*H/100+1:zone=name
 return dict(pixels=len(x),bbox=box,zone=zone)
rows=[];comp=[]
for w in [320,1280,7680]:
 blank=render(w,None)
 if w==1280:png(out/"blank.png",blank)
 assert blank.max()<32
 for ext in ('vtt','ass'):
  for group in ['twin','distinct']:
   hashes=[]
   for swapped in (False,True):
    key=group+('-swap' if swapped else '')
    # Unmodified source singletons and their placement inversions are rendered independently.
    frames={part:render(w,key+'-'+part+'.'+ext) for part in ['both','left','right']}
    b=frames['both'];hashes.append(sha(b))
    if w==1280:
     for part,img in frames.items():png(out/(key+"-"+ext+"-"+part+".png"),img)
    r=dict(width=w,mode=ext,case=key,hashes={k:sha(a) for k,a in frames.items()},ink=measure(b>=48))
    for who,peer in [('left','right'),('right','left')]:
     r[who]={'solo':measure(frames[who]>=48),'remove':measure(np.abs(b.astype('int16')-frames[peer])>=32)}
    r['placement']=all(r[t]['remove']['zone']==t and r[t]['solo']['zone']==t for t in coords)
    rows.append(r)
    print(w,ext,key,*[r[t]['remove']['zone'] for t in coords],r['placement'],flush=True)
    del b,frames
   comp.append(dict(width=w,mode=ext,group=group,sameAfterSwap=hashes[0]==hashes[1]))
for key,data in [('render',rows),('swap',comp),('decoder',logs)]:
 (out/(key+'.json')).write_text(json.dumps(data,indent=1,ensure_ascii=False)+'\n')
assert len(rows)==24
for r in rows:
 assert r['placement']==(r['mode']=='ass' and 'swap' not in r['case'])
 for who,opposite in [('left','right'),('right','left')]:
  if r['mode']=='ass':
   assert r[who]['solo']['zone']==r[who]['remove']['zone']==(opposite if 'swap' in r['case'] else who)
  else:
   assert r[who]['solo']['zone']=='elsewhere'
   assert r[who]['remove']['zone']==('none' if r['case'].startswith('twin') else 'elsewhere')
for c in comp:assert c['sameAfterSwap']==(c['mode']=='vtt' or c['group']=='twin')
