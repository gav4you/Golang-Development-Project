"""Isolated software decodes. No expected ID or rendition name enters the detector."""
from pathlib import Path as P
import sys,subprocess as sp,json,hashlib
sha=lambda x:hashlib.sha256(x).hexdigest()
def scan(data):
 ff=['ffprobe','-v','error','-threads','2','-i','pipe:0','-show_entries','stream=time_base,width,height:frame=pts,pict_type,key_frame:packet=pts,dts,duration,flags','-of','json']
 r=json.loads(sp.check_output(ff,input=data))
 frames=[(f['pts'],f['pict_type'],f['key_frame']) for f in r['packets_and_frames'] if f['type']=='frame']
 packets=[(p['dts'],p['pts'],p['duration'],p['flags']) for p in r['packets_and_frames'] if p['type']=='packet']
 pix=sp.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-threads','2','-i','pipe:0','-vf','crop=1024:16:0:48,extractplanes=y','-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1'],input=data)
 assert len(frames)==len(packets)==30 and len(pix)==30*16384 and frames[0][2] and packets[0][3].startswith('K')
 assert [f[0] for f in frames]==sorted(p[1] for p in packets)
 ids=[];levels=[]
 for j in range(30):
  a=pix[16384*j:16384*(j+1)]
  vals=[round(sum(sum(a[1024*y+48+i*64:1024*y+64+i*64]) for y in range(16))/256,2) for i in range(16)]
  bits=[int(t>192) if t<64 or t>192 else None for t in vals]
  ok=None not in bits and bits[-2:]==[1,0] and all(bits[k]!=bits[k+7] for k in range(7))
  ids.append(sum(bits[k]<<k for k in range(7)) if ok else None);levels.append(vals)
 return dict(stream=r['streams'][0],sha=sha(data),frames=frames,packets=packets,ids=ids,luma=levels)
out=P(sys.argv[2]);out.mkdir()
for p in sorted(P(sys.argv[1]).iterdir()):
 rows=[scan((p/'init.mp4').read_bytes()+(p/f'v{j}.m4s').read_bytes()) for j in range(3)]
 (out/(p.name+'.json')).write_text(json.dumps(rows,sort_keys=True,indent=1)+'\n')
 print(p.name,[r['frames'][0][0] for r in rows],[r['ids'][0] for r in rows],flush=True)
