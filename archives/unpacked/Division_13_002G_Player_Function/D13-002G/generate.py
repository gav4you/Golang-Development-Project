"""Independent offline generator for pinned, unminified GoESM output only."""
from pathlib import Path
from hashlib import sha256
import json,sys,gzip,re
def sha(b):return sha256(b).hexdigest()
pins={'order':'f4e9eb2b7771ed955bd12daf47d0ec2cd6d62b145e4d0ba7777b4a1decd66a6b','override':'0e05a2d4122ce56abfa36fcef1d6d43447989f293691aaaf9dc38063d2b33761'}
def check(case,b):
 if pins.get(case)!=sha(b):raise ValueError('unreviewed compiler output')
def make(root,case,mode):
 raw=Path('archive',case,'div13.js').read_bytes()
 check(case,raw)
 # Replace the CLI driver after all runtime and package startup sections.
 core,tail=raw.decode().split('// example.org/div13.ts\n')
 assert 'runMain(main);' in tail
 ui=Path('cmd/split/ui.js').read_text()
 page=Path('cmd/split/index.html').read_text()
 site=root/case/mode
 public=site/'public'
 public.mkdir(parents=True)
 files={}
 def put(path,body,why):
  b=body.encode();p=public/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
  files[path]=dict(sha256=sha(b),decoded=len(b),gzip9=len(gzip.compress(b,compresslevel=9,mtime=0)),reason=why)
 if mode=='bundle':
  loader='async function load(){return Play}\n'
 else:
  start=core.index('function Start() {');end=core.index('\n}\n',start)+3
  work=core[start:end]
  play='function Play() {\n  return Start();\n}\n'
  assert core.count(play)==1
  core=core[:start]+core[end:]
  core=core.replace(play,'')
  assert not re.search(r"\b(?:Start|Play)\(",core)
  extra=''
  args='CountPlay,Dispatch'
  if mode in ['late','omit']:
   assert case=='override'
   init='function $init13() {\n  InstallP();\n}\n$init13();\n'
   assert core.count(init)==1
   core=core.replace(init,'')
   if mode=='late':
    args+=',InstallP'
    extra='if(!called){called=true;InstallP()}\n'
  action=('let called=false;\n' if extra else '')+'export function run('+args+'){\n'+extra+work+play+'return Play();\n}\n'
  name='action-'+sha(action.encode())+'.js'
  put(name,action,'Play calls Start with owner functions and 100 cue IDs')
  loader="async function load(){const m=await import('./"+name+"');return ()=>m.run("+args+")}\n"
 core+='\n{\n'+loader+ui+'}\n'
 entry='course-'+sha(core.encode())+'.js'
 put(entry,core,'GoESM runtime, package startup, registry, Open, guarded controls'+(' and player' if mode=='bundle' else ''))
 put('course/1/index.html',page.replace('@ENTRY@',entry),'Navigation with 100 selected lesson titles')
 (site/'report.json').write_text(json.dumps(dict(case=case,mode=mode,source=sha(raw),files=files),indent=2)+'\n')
 return files
root=Path(sys.argv[1]);root.mkdir()
for case in pins:
 b=Path('archive',case,'div13.js').read_bytes()
 for bad in [b+b' ', b.replace(b'InstallM();',b'Start();'),Path('archive/unordered/div13.js').read_bytes()]:
  try:check(case,bad)
  except ValueError:continue
  raise AssertionError('unreviewed input accepted')
 for mode in ['bundle','split']+(['late','omit'] if case=='override' else []):
  files=make(root,case,mode)
  print(case,mode,[(k.split('-')[0],v['gzip9']) for k,v in files.items()])
assert next((root/'order/split/public').glob('action*')).name==next((root/'override/split/public').glob('action*')).name
