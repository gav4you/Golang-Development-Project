from pathlib import Path
import subprocess as sp,sys,json
root=Path(sys.argv[1]);root.mkdir()
def encode(name,w,h,b,swap=False):
 p=root/name;p.mkdir()
 filters=[]
 # 7 one-bit cells and their complements plus two reference cells.
 source='if(eq(n,45),44,n)' if swap else 'n'
 for i in range(7):
  for bit in [0,1]:
   x=32+64*(i+7*bit)
   filters.append(f"drawbox=x={x}:y=32:w=48:h=48:c=white:t=fill:enable='eq(mod(floor(({source})/{2**i}),2),{1-bit})'")
 filters+=['drawbox=x=928:y=32:w=48:h=48:c=white:t=fill']
 args=['ffmpeg','-hide_banner','-nostdin','-loglevel','warning','-f','lavfi','-i',f'color=black:s={w}x{h}:r=30000/1001','-vf',','.join(filters),'-frames:v','90','-an','-pix_fmt','yuv420p','-c:v','libx264','-preset','ultrafast','-crf','20','-threads','3','-g','30','-keyint_min','30','-sc_threshold','0','-bf',str(b),'-x264-params','b-adapt=0:open-gop=0','-f','hls','-hls_segment_type','fmp4','-hls_flags','independent_segments','-hls_time','1','-hls_playlist_type','vod','-hls_segment_filename','v%d.m4s','index.m3u8']
 (p/'command.json').write_text(json.dumps(args))
 sp.run(args,cwd=p,check=True)
 print(name,(p/'index.m3u8').read_text().splitlines()[-7:],flush=True)
for key,w,h,b,swap in [('low0',1920,1080,0,False),('low2',1920,1080,2,False),('bad2',1920,1080,2,True),('high0',7680,4320,0,False),('high2',7680,4320,2,False)]:
 encode(key,w,h,b,swap)
