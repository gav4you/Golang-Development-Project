from pathlib import Path
import hashlib,base64,json,sys,re,gzip
root=Path(sys.argv[1]);root.mkdir()
def h(b):return hashlib.sha256(b).hexdigest()
def get(k):return (Path('cmd/split')/k).read_text()
src=Path('seed/div13.js').read_bytes()
assert h(src)=='0e05a2d4122ce56abfa36fcef1d6d43447989f293691aaaf9dc38063d2b33761'
assert h(Path('seed/native.txt').read_bytes())=='0e8638ce661b77f874b7b426360a8b7154f00d0373da28104d486d3917fbb5ad'
core=src.decode().split('// example.org/div13.ts\n')[0]
work=re.search(r'function Start\(\) \{.*?\n\}\n',core,re.S)[0]
play='function Play() {\n  return Start();\n}\n'
eager=core.replace(work,'').replace(play,'')
assert '  InstallP();\n' in eager and 'function Play()' not in eager
action=('export function run(CountPlay,Dispatch){\n'+work+play+'return Play();\n}\n').encode()
a='action-'+h(action)+'.js'
ids=re.findall(r' \[(\d{3}):([a-f0-9]{64})\]',work)
assert len(ids)==100 and all(int(t)==10*i for i,(t,v) in enumerate(ids))
binary=b''.join(bytes.fromhex(v) for t,v in ids)
b='cues-'+h(binary)+'.bin'
for label,loader,payload,body in [
 ('module',"async function load(){const m=await import('./"+a+"');return ()=>m.run(CountPlay,Dispatch)}\n",a,action),
 ('packed',get('pack.js').replace('@BIN@',b).replace('@HASH@',base64.b64encode(hashlib.sha256(binary).digest()).decode()),b,binary)]:
 d=root/label/'public';d.mkdir(parents=True)
 js=(eager+'\n{\n'+loader+get('ui.js')+'}\n').encode()
 n='course-'+h(js)+'.js'
 doc=get('index.html').replace('@ENTRY@',n).encode()
 files={}
 for f,data,why in [('course/1/index.html',doc,'Selected course and 100 lesson titles'),(n,js,'GoESM runtime, startup incl. InstallP, Open and controls'),(payload,body,'Play uses 100 cue IDs'+(' and lazy code' if label=='module' else ' in original order'))]:
  target=d/f;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
  files[f]=dict(sha256=h(data),decoded=len(data),gzip9=len(gzip.compress(data,9,mtime=0)),why=why)
 if label=='module':
  assert {k:v['sha256'] for k,v in files.items()}=={k:v['sha256'] for k,v in json.load(open('original.json'))['files'].items()}
 (d.parent/'report.json').write_text(json.dumps(files,indent=2)+'\n')
 print(label,[(x['decoded'],x['gzip9']) for x in files.values()])
