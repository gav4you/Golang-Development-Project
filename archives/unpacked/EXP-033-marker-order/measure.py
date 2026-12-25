"""Decode without consulting the generator or injection table. Uses the original EXP-012 judge."""
from pathlib import Path
import array,cmath,sys,subprocess,json,math
import baseline
def ff(p,*args):
 return subprocess.check_output(['ffmpeg','-nostdin','-xerror','-v','error','-threads','3','-i',str(p),*args])
def cells(p,times):
 # 256 x 64 Y plane contains [0,64), [96,160), [192,256). Keep original luma range.
 data=ff(p,'-an','-vf','crop=256:64:512:192','-pix_fmt','yuv420p','-f','rawvideo','-')
 frame=256*64*3//2
 assert len(data)==90*frame
 rows=[]
 for i in range(90):
  start=i*frame
  y=[sum(sum(data[k:k+64]) for k in range(start+x,start+x+256*64,256))/4096 for x in (0,96,192)]
  code=[j+1 for j,val in enumerate(y) if val>192 and max(y[:j]+y[j+1:])<64]
  rows.append([i,[round(v,3) for v in y],code[0] if len(code)==1 else 0])
 active=set();ids=[]
 for t in times:
  i=round(t*30/1000)
  active.update([i,i+1])
  ids.append(rows[i][2] if i+1<len(rows) and rows[i][2]==rows[i+1][2] else 0)
 if any(max(y)>=64 and i not in active for i,y,_ in rows):ids.append(0)
 return ids,[r for r in rows if r[0] in active or max(r[1])>=64]
waves=[[cmath.exp(2j*math.pi*j*f/48000) for j in range(960)] for f in (600,1000,1400)]
def tones(p,times):
 a=array.array('h',ff(p,'-map','0:a:0','-f','s16le','-'))
 if sys.byteorder=='big':a.byteswap()
 ids=[];raw=[]
 for t in times:
  block=a[(t+5)*48:(t+25)*48];assert len(block)==960
  energy=sum(x*x for x in block)
  scores=[2*abs(sum(x*w for x,w in zip(block,wave)))**2/(960*energy) for wave in waves]
  raw.append([round(s,6) for s in scores])
  ids.append(1+scores.index(max(scores)) if max(scores)>=.8 and sorted(scores)[-2]<.1 else 0)
 return ids,raw
def compare(r):
 v=r['visual_ids'];a=r['audio_ids']
 agree=v==a and len(v)==3 and 0 not in v
 r['pair_only']=r['marker_result'] if agree else 'invalid-ID'
 r['ordered']=r['marker_result'] if agree and a==[1,2,3] else 'invalid-ID'
if __name__=='__main__':
 results=[];cache={}
 for p in sorted(Path('clips').glob('*.mp4')):
  r=baseline.detect(p)
  h=r['video_sha256']
  if h not in cache:cache[h]=cells(p,r['visual_ms'])
  r['visual_ids'],r['luma']=cache[h]
  r['audio_ids'],r['tone_energy']=tones(p,r['audio_ms'])
  compare(r)
  print(p.name,r['visual_ids'],r['audio_ids'],r['marker_result'],r['pair_only'],r['ordered'],flush=True)
  results.append(r)
 Path('measured.json').write_text(json.dumps(results,indent=2)+'\n')
