import json,subprocess as sp,sys
from pathlib import Path as P
root=P(sys.argv[1])
for name,model,extra in [
 ('low1','low2',['-bf','1']),
 ('signed','low2',['-hls_segment_options','movflags=+negative_cts_offsets']),
 ('movie','low2',['-hls_segment_options','movie_timescale=30000']),
 ('noedit','low2',['-hls_segment_options','use_editlist=0']),
 ('shift0','low0',['-output_ts_offset','0.066733']),
 ('noPyramid','low2',['-x264-params','b-adapt=0:open-gop=0:b-pyramid=none']),
 ('clock','low2',['-hls_segment_options','video_track_timescale=90000'])]:
 p=root/name;p.mkdir()
 cmd=json.loads((root/model/'command.json').read_text())
 for key in ('-bf','-x264-params'):
  if key in extra:
   i=cmd.index(key);del cmd[i:i+2]
 cmd[-1:-1]=extra
 (p/'command.json').write_text(json.dumps(cmd))
 sp.run(cmd,cwd=p,check=True)
 b=(p/'init.mp4').read_bytes()+(p/'v0.m4s').read_bytes()
 for flag in (0,1):
  pts=sp.check_output(['ffprobe','-v','error','-ignore_editlist',str(flag),'-i','pipe:0','-show_entries','packet=pts,dts,duration','-of','csv=p=0'],input=b).decode().splitlines()
  print(name,flag,pts[:3],flush=True)
