import json,sys,subprocess
from pathlib import Path as P
root=P(sys.argv[1]);root.mkdir()
for name,b,clock,avoid,edit in [('one',1,30000,False,1),('three',3,30000,False,1),('ninety',2,90000,False,1),('zero',2,30000,True,1),('bare',2,30000,False,0),('control',0,30000,False,1)]:
 cmd=json.loads(P('seed/signed/command.json').read_text())
 cmd[cmd.index('-bf')+1]=str(b)
 cmd[cmd.index('-hls_segment_options')+1]+=f':video_track_timescale={clock}:use_editlist={edit}'
 if avoid:cmd[-1:-1]=['-avoid_negative_ts','disabled']
 dest=root/name;dest.mkdir()
 (dest/'command.json').write_text(json.dumps(cmd))
 subprocess.run(cmd,cwd=dest,check=True)
 print(name,flush=True)
