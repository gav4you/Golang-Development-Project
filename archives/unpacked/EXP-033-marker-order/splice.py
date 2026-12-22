"""Holdout: cut the encoded clean input into seconds and reassemble without marker generation."""
import subprocess as sp,json
from pathlib import Path
from measure import baseline,tones,cells,compare
out=Path('splice');out.mkdir(exist_ok=True)
allrows=[]
for order in ['123','113','321']:
 p=out/(order+'.mp4')
 cmd=['ffmpeg','-nostdin','-v','error','-xerror','-y','-filter_complex_threads','1']
 filters=[]
 for i,n in enumerate(order):
  cmd+=['-threads','1','-ss',str(int(n)-1),'-t','1','-i','clips/clean.mp4']
  filters+=[f'[{i}:v]trim=end_frame=30,setpts=PTS-STARTPTS[v{i}]',f'[{i}:a]atrim=end_sample=48000,asetpts=PTS-STARTPTS[a{i}]']
 filters+=['[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]']
 cmd+=['-filter_complex',';'.join(filters),'-map','[v]','-map','[a]','-r','30','-fps_mode','cfr','-c:v','libx264','-preset','ultrafast','-threads','3','-crf','25','-g','30','-c:a','aac','-b:a','64k',str(p)]
 sp.run(cmd,check=True)
 r=baseline.detect(p)
 r['visual_ids'],r['luma']=cells(p,r['visual_ms'])
 r['audio_ids'],r['tone_energy']=tones(p,r['audio_ms'])
 compare(r)
 print(order,r['visual_ids'],r['audio_ids'],r['offsets_ms'],r['marker_result'],r['pair_only'],r['ordered'],flush=True)
 allrows.append(r)
Path('spliced.json').write_text(json.dumps(allrows,indent=2)+'\n')
