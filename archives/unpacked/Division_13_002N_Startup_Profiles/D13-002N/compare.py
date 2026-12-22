from pathlib import Path
import subprocess as sp,hashlib,gzip,json,sys,zlib
def sha(b):return hashlib.sha256(b).hexdigest()
out=Path(sys.argv[1]);out.mkdir()
rows=[]
for case in ['order','override','unordered']:
 root=Path('archive',case)
 native=(root/'native.txt').read_bytes()
 assert all((root/f'native{v}.txt').read_bytes()==native for v in [21,27])
 for file,mode in [('div13.js','module'),('gopher.js','commonjs')]:
  b=(root/file).read_bytes()
  pre=b"Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});\n"
  r=sp.run(['node','--input-type='+mode],input=pre+b,capture_output=True,timeout=20,check=True)
  assert not r.stderr and (r.stdout==native)==(case!='unordered')
  (out/(case+'-'+file+'.txt')).write_bytes(r.stdout)
  rows.append(dict(case=case,file=file,input=sha(b),native=sha(native),observed=sha(r.stdout),match=r.stdout==native,gzip9_Python=len(gzip.compress(b,compresslevel=9,mtime=0)),opening=r.stdout.decode().splitlines()[0]))
(out/'matrix.json').write_text(json.dumps(rows,indent=2)+'\n')
