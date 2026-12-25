import json,subprocess as sp,sys
from pathlib import Path as P
root=P(sys.argv[1])
for name,model,extra in [
 ('avoid','low2',['-avoid_negative_ts','disabled']),
 ('mux','low2',['-hls_segment_options','avoid_negative_ts=disabled']),
 ('both','low2',['-avoid_negative_ts','disabled','-hls_segment_options','avoid_negative_ts=disabled']),
 ('delay','low2',['-hls_segment_options','movflags=+delay_moov:avoid_negative_ts=disabled']),
 ('match0','low0',['-hls_segment_options','movie_timescale=30000','-output_ts_offset','0.066733']),
 ('exact','low2',['-hls_segment_options','movie_timescale=30000:video_track_timescale=90000:use_editlist=0'])]:
 p=root/name;p.mkdir()
 cmd=json.loads((root/model/'command.json').read_text())
 cmd[-1:-1]=extra
 (p/'command.json').write_text(json.dumps(cmd))
 sp.run(cmd,cwd=p,check=True)
 b=(p/'init.mp4').read_bytes()+(p/'v0.m4s').read_bytes()
 for flag in (0,1):
  pts=sp.check_output(['ffprobe','-v','error','-ignore_editlist',str(flag),'-i','pipe:0','-show_entries','packet=pts,dts,duration','-of','csv=p=0'],input=b).decode().splitlines()
  print(name,flag,pts[:2],flush=True)
