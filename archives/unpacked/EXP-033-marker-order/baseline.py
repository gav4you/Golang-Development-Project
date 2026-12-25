"""Offline calibration. The detector reads only MP4 files, never the expected offsets."""
import array,hashlib,json,re,subprocess as sp,sys
from pathlib import Path
from fractions import Fraction
def run(*args):
 return sp.check_output(args)
def require(cond,message):
 if not cond: raise ValueError(message)
def judge(v,a):
 if len(v)!=3 or len(a)!=3:return 'inconclusive-count'
 errors=[abs(x-y) for x,y in zip(v,a)]
 if max(errors)>200:return 'inconclusive-pairing'
 if max(errors)>52:return 'outside'
 if max(errors)>=48:return 'inconclusive-boundary'
 return 'within'
def detect(p):
 def ff(*args):return run('ffmpeg','-nostdin','-xerror','-v','error','-threads','3','-i',str(p),*args)
 def probe(*args):return json.loads(run('ffprobe','-v','error',*args,'-of','json',str(p)))
 streams=probe('-show_entries','stream=codec_type,codec_name,profile,level,width,height,sample_rate,start_time,duration,avg_frame_rate,channels,time_base')['streams']
 v,a=streams
 require((v['width'],v['height'],Fraction(v['avg_frame_rate']))==(7680,4320,30),'video format')
 require(a['sample_rate']=='48000' and a['channels']==1,'audio format')
 meta=all(abs(float(v[k])-float(a[k]))<=.05 for k in ['start_time','duration'])
 h=hashlib.sha256(ff('-map','0:v','-c:v','copy','-f','h264','-')).hexdigest()
 # Work only with zero-based synthetic tracks. Never fabricate timing for other media.
 require(float(v['start_time'])==float(a['start_time'])==0,'non-zero start')
 raw=ff('-vf','crop=64:64:192:192,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=-','-an','-f','null','-').decode()
 marks=re.findall(r'frame:(\d+)\s+pts:(\d+)\s+pts_time:([0-9.]+)\s+lavfi.signalstats.YAVG=([0-9.]+)',raw)
 require(len(marks)==90,'frame count')
 visual=[];last=False
 for i,(n,pts,t,y) in enumerate(marks):
  sec=int(pts)*Fraction(v['time_base'])
  require(int(n)==i and sec==Fraction(i,30) and abs(float(t)-float(sec))<.00001,'PTS discontinuity')
  bright=float(y)>128
  if bright and not last:visual.append(float(sec*1000))
  last=bright
 frames=probe('-select_streams','a:0','-show_frames','-show_entries','frame=pts,nb_samples')['frames']
 count=0
 for f in frames:
  require(int(f['pts'])*Fraction(a['time_base'])==Fraction(count,48000),'audio discontinuity')
  count+=f['nb_samples']
 pcm=array.array('h',ff('-map','0:a:0','-f','s16le','-'))
 if sys.byteorder=='big':pcm.byteswap()
 require(len(pcm)==count and count>=144000,'audio extent')
 # Find the first 1 ms RMS block above threshold. Ignore codec padding outside 3s.
 tones=[];active=False;duration=0
 for ms in range(3000):
  loud=sum(x*x for x in pcm[ms*48:(ms+1)*48])>48*1000**2
  if loud and not active:tones.append(ms);duration=0
  if loud:duration+=1
  if not loud and active:require(25<=duration<=35,'invalid pulse width')
  active=loud
 require(not active,'truncated pulse')
 offsets=[x-y for x,y in zip(tones,visual)] if len(tones)==len(visual)==3 else None
 ends=(max(abs(tones[i]-visual[i]) for i in [0,-1])<=50 if len(tones)>=2 and len(visual)>=2 else None)
 return dict(file=p.name,streams=streams,video_sha256=h,frames=len(marks),decoded_samples=count,visual_ms=visual,audio_ms=tones,offsets_ms=offsets,metadata_pass=meta,endpoints_pass=ends,signed_average_pass=abs(sum(offsets)/len(offsets))<=50 if offsets else None,marker_result=judge(visual,tones))
if __name__=='__main__':
 records=[]
 for p in sorted(Path('clips').glob('*.mp4')):
  r=detect(p);records.append(r);print(p.name,r['offsets_ms'],r['marker_result'],flush=True)
 Path('measured.json').write_text(json.dumps(records,indent=2)+'\n')
