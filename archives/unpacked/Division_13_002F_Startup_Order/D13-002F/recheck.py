import subprocess as sp,json,hashlib,sys
from pathlib import Path
r=json.loads(Path('results.json').read_text())
rows=[]
for k in ['order','order-fixed']:
 d=Path('archive')/k
 native=Path('native.txt').read_bytes()
 for f in ['native.txt','native21.txt','native27.txt']:assert (d/f).read_bytes()==native
 for f,mode in [('div13.js','module'),('gopher.js','commonjs')]:
  raw=(d/f).read_bytes()
  pre=b"Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});\n"
  obs=sp.run(['node','--input-type='+mode],input=pre+raw,capture_output=True,timeout=15,check=True)
  assert not obs.stderr
  Path(sys.argv[1],k+'-'+f+'.txt').write_bytes(obs.stdout)
  match=obs.stdout==native
  assert match==(k=='order-fixed')
  assert obs.stdout==(native if match else Path('m.expected').read_bytes())
  rows.append(dict(case=k,file=f,match=match,input_sha256=hashlib.sha256(raw).hexdigest(),output_sha256=hashlib.sha256(obs.stdout).hexdigest(),opening=obs.stdout.decode().splitlines()[0]))
print(json.dumps(rows,indent=2))
