import json,math,subprocess as sp,struct,tempfile
from pathlib import Path
def ff(*args,raw=None):
 sp.run(['ffmpeg','-y','-nostdin','-v','error',*args],input=raw,check=True)
def make():
 out=Path('clips'); out.mkdir(exist_ok=True)
 fixtures={'aligned':[500,1500,2500],'late':[500,1580,2500],'early':[500,1420,2500],
           'cancel':[580,1500,2420],'within':[500,1540,2500],
           'missing':[500,2500],'extra':[500,1500,1660,2500],'boundary':[500,1550,2500]}
 with tempfile.TemporaryDirectory() as tmp:
  vid=tmp+'/base.mp4'
  vf="drawbox=x=96:y=96:w=320:h=320:color=white:t=fill:enable='between(mod(n,30),15,16)'"
  ff('-f','lavfi','-i','color=c=black:s=7680x4320:r=30:d=3','-vf',vf,'-frames:v','90',
     '-c:v','libx264','-preset','ultrafast','-crf','20','-g','30','-threads','4','-pix_fmt','yuv420p',vid)
  for key,times in fixtures.items():
   data=bytearray(48000*3*2)
   for t in times:
    for j in range(1440):
     sample=round(5500*math.sin(2*math.pi*j/48))
     struct.pack_into('<h',data,(t*48+j)*2,sample)
   ff('-i',vid,'-f','s16le','-ar','48000','-ac','1','-i','pipe:0','-map','0:v:0','-map','1:a:0',
      '-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart',str(out/(key+'.mp4')),raw=data)
 Path('injections.json').write_text(json.dumps(fixtures,indent=2)+'\n')
if __name__=='__main__':make()
