from probe import *
def video():
 d=P('video')
 b=(d/'init.mp4').read_bytes()+b''.join((d/f'v{i}.m4s').read_bytes() for i in range(3))
 raw=sp.check_output(['ffmpeg','-v','error','-threads','2','-i','pipe:','-vf','crop=1024:16:0:48,extractplanes=y','-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:'],input=b)
 pix=np.frombuffer(raw,dtype='u1').reshape(90,16,1024)
 frames=json.loads(sp.check_output(['ffprobe','-v','error','-i','pipe:','-show_entries','stream=time_base:frame=pts','-of','json'],input=b))
 assert frames['streams'][0]['time_base']=='1/30000' and len(frames['frames'])==90
 for i,f in enumerate(frames['frames']):
  v=[pix[i,:,48+k*64:64+k*64].mean() for k in range(16)]
  assert all(z<64 or z>192 for z in v)
  bits=[int(z>192) for z in v]
  assert bits[14:]==[1,0] and all(bits[k]!=bits[k+7] for k in range(7))
  assert sum(bits[k]<<k for k in range(7))==i and f['pts']==i*1001
 return [frames['frames'][n]['pts']*48000//30000 for n in [15,30,45,60,75]]
times=video()
templates=[]
for k in range(5):
 rng=np.random.default_rng(501+k)
 x=np.repeat(rng.choice([-1.,1.],size=180),8)
 templates.append(np.rint(np.convolve(x,np.ones(5)/5,'same')*np.hanning(len(x))*19000))
def detect(start,v):
 out=[]
 for idx,t in enumerate(times):
  x=v[t-start-7200:t-start+7200+1440,0].astype(float)
  z=[]
  for y in templates:
   scores=np.correlate(x,y,'valid')
   p=int(scores.argmax())
   z.append([round(float(scores[p]/max(1,np.linalg.norm(y)*np.linalg.norm(x[p:p+len(y)]))),5),p-7200])
  peak,offset=z[idx]
  out.append([offset if peak>=0.6 and z[idx]==max(z) else None,peak])
 return out
def classify(rows):
 if any(r[0] is None for r in rows):return 'unknown'
 m=max(abs(r[0]) for r in rows)
 return 'inside' if m<48*48 else 'outside' if m>52*48 else 'unknown'
def run_markers(out):
 records={}
 for delay in [0,-40,40,60,80,'missing']:
  pcm=np.zeros((144144,2),dtype='<i2')
  for j,t in enumerate(times):
   if j==2 and delay=='missing':continue
   pos=t+(delay*48 if type(delay)==int else 0)
   pcm[pos:pos+1440,:]=templates[j][:,None]
  r={'source':[0,pcm]}
  work=out/str(delay);work.mkdir()
  sp.run(['ffmpeg','-v','error','-f','s16le','-ar','48000','-ac','2','-i','pipe:','-c:a','aac','-b:a','128k','-avoid_negative_ts','disabled','-f','hls','-hls_time','1.001','-hls_segment_type','fmp4','-hls_playlist_type','vod','-hls_segment_filename','a%d.m4s','index.m3u8'],cwd=work,input=pcm.tobytes(),check=True)
  b=(work/'init.mp4').read_bytes()+b''.join(p.read_bytes() for p in sorted(work.glob('*.m4s')))
  r.update(decode(b,48000))
  for tag,mode,parser in [('direct','file',False),('queue','queue',True)]:
   rows,body=gst.probe(mode,parser)
   assert all(row[6]==4096 and round(row[3]*48000/1e9)==k*1024 for k,row in enumerate(rows))
   r[tag]=[0,np.frombuffer(body,dtype='<i2').reshape(-1,2)]
  scores={k:detect(*v) for k,v in r.items()}
  verdicts={k:classify(x) for k,x in scores.items()}
  print(delay,verdicts,[(k,x[2])for k,x in scores.items()],flush=True)
  records[str(delay)]=dict(input=sha(b),scores=scores,verdicts=verdicts,hashes={k:sha(v[1]) for k,v in r.items()})
 (out/'markers.json').write_text(json.dumps(records,indent=1)+'\n')
if __name__=='__main__':
 out=P(sys.argv[1]).resolve();out.mkdir()
 with tempfile.TemporaryDirectory() as tdir:
  before=os.getcwd()
  try:
   os.chdir(tdir)
   run_markers(out)
  finally:os.chdir(before)
