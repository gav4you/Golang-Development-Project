"""Compare a trusted local Go SDK against the staged and direct predictions."""
import subprocess,json,os,re
from pathlib import Path
root=Path(__file__).resolve().parent/'qualification'
env=dict(os.environ,GOTOOLCHAIN='local',GOWORK='off',GOPROXY='off',GOENV='off',CGO_ENABLED='0')
version=subprocess.run(['go','version'],capture_output=True,text=True,timeout=5,env=env)
if not re.match(r'^go version go[0-9]+\.',version.stdout):raise SystemExit('Trusted Go SDK required')
print(version.stdout.strip())
case=json.loads((root/'manifest.json').read_text())[0]
for flags in [[],['-gcflags=-N -l']]:
 r=subprocess.run(['go','run',*flags,'.'],cwd=root/'fixtures'/'common'/case['id'],capture_output=True,text=True,env=env,timeout=120)
 print(flags,r.stdout,r.stderr)
 if r.returncode or r.stdout.rstrip('\r\n')!=case['expected']:raise SystemExit('Native Go disagreement or build failure. Inspect raw output before compiler scoring.')
