from pathlib import Path
import json, subprocess, os, sys
root=Path(__file__).resolve().parent/'compiler_qualification_v0.1'
env=dict(os.environ,GOTOOLCHAIN='local',GOWORK='off',GOPROXY='off')
try:
 version=subprocess.run(['go','version'],capture_output=True,text=True,timeout=5,env=env)
 if not version.stdout.startswith('go version go'):sys.exit('Go SDK unavailable')
except (FileNotFoundError,subprocess.TimeoutExpired):sys.exit('Go SDK unavailable')
print(version.stdout.strip())
failed=0
for case in json.loads((root/'manifest.json').read_text()):
 d=root/'fixtures'/case['profile']/case['id']
 try:
  r=subprocess.run(['go','run','.'],cwd=d,env=env,timeout=90,capture_output=True,text=True)
  ok=r.returncode==0 and r.stdout.rstrip('\r\n')==case['expected']
  print(case['id'],'PASS' if ok else 'FAIL',r.stdout.strip(),r.stderr.strip())
  failed+=int(not ok)
 except subprocess.TimeoutExpired:
  print(case['id'],'TIMEOUT');failed+=1
sys.exit(int(failed>0))
