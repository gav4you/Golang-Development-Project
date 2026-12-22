from pathlib import Path
import json,math,struct,subprocess as sp,tempfile
def ff(*args,raw=None):
 sp.run(['ffmpeg','-y','-nostdin','-v','error',*args],input=raw,check=True)
# Three one-hot markers plus the original common patch. Digits are IDs, not timestamps.
fixtures={
 'clean':('123','123',0),'within':('123','123',40),'boundary':('123','123',50),
 'late':('123','123',80),'early':('123','123',-80),
 'replaceTone':('123','113',0),'reverseTone':('123','321',0),
 'replaceFlash':('113','123',0),'sharedReplay':('113','113',0),
 'sharedReverse':('321','321',0),'unmarked':('103','123',0),
 'unknownTone':('123','143',0),'mixedTone':('123','153',0),
 'sameCode':('123','163',0)}
out=Path('clips');out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
 for ids in sorted(set(x[0] for x in fixtures.values())):
  vid=tmp+'/'+ids+'.mp4'
  vf=["drawbox=x=96:y=96:w=320:h=320:color=white:t=fill:enable='between(mod(n,30),15,16)'"]
  for i,c in enumerate(ids):
   if c!='0':
    vf.append(f"drawbox=x={512+96*(int(c)-1)}:y=192:w=64:h=64:color=white:t=fill:enable='between(n,{15+i*30},{16+i*30})'")
  ff('-f','lavfi','-i','color=c=black:s=7680x4320:r=30:d=3','-vf',','.join(vf),'-frames:v','90','-c:v','libx264','-preset','ultrafast','-crf','20','-g','30','-threads','4','-pix_fmt','yuv420p',vid)
  for key,(v,a,offset) in fixtures.items():
   if ids!=v:continue
   data=bytearray(48000*3*2)
   for pos,c in enumerate(a):
    t=500+pos*1000+(offset if pos==1 else 0)
    hz={'1':[600],'2':[1000],'3':[1400],'4':[1800],'5':[600,1000],'6':[1000]}[c]
    for j in range(1440):
     amp=3800 if c=='6' else 5500
     sample=round(amp*sum(math.sin(2*math.pi*j*h/48000) for h in hz)/len(hz))
     struct.pack_into('<h',data,(t*48+j)*2,sample)
   ff('-i',vid,'-f','s16le','-ar','48000','-ac','1','-i','pipe:0','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart',str(out/(key+'.mp4')),raw=data)
   print(key,flush=True)
Path('injections.json').write_text(json.dumps(fixtures,indent=2)+'\n')
