import json,sys,subprocess
from pathlib import Path
root=Path(sys.argv[1])
for name,model in [('fixed8','high2'),('fixed90','clock'),('fixed1','low1'),('wrong','bad2')]:
 p=root/name;p.mkdir()
 cmd=json.loads((root/model/'command.json').read_text())
 cmd[-1:-1]=['-avoid_negative_ts','disabled']
 (p/'command.json').write_text(json.dumps(cmd))
 subprocess.run(cmd,cwd=p,check=True)
 print(name,flush=True)
