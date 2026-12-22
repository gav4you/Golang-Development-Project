"""Test-only metadata adapter for three hand-fixed graphs. Never used in reference.sh.
Supply the import manifest to an archived builder when the Go SDK is absent.
This is not go list, a Go parser, an SDK, a native run or an arbitrary-project importer.
"""
import os,sys,json,subprocess,tempfile,hashlib
from pathlib import Path
app=Path(sys.argv[1]).resolve()
assert hashlib.sha256(app.read_bytes()).hexdigest()=='216e27a8b8fc6db0a668298168d84fa59bb10909a80c023a650984e4d80407f9'
out=Path(sys.argv[2]).resolve()
out.mkdir()
root='example.org/div13/'
for case in ('order','override','barrier'):
 src=(Path('witness') if case=='barrier' else Path('evidence/build')/case)/'src'
 graph={'registry':[], 'player':['registry'],'zeta':['registry'],'alpha':['zeta'],'middle':['registry'],'course':['alpha','middle','player','registry']}
 if case=='barrier':
  graph['zz']=[];graph['middle'].append('zz')
 d=out/case;d.mkdir()
 inputs=[]
 for name,deps in graph.items():
  p=src/name
  files=sorted(f.name for f in p.glob('*.go'))
  assert files
  inputs.append(dict(ImportPath=root+name,Dir=name,GoFiles=files,Imports=[root+i for i in deps]))
 meta=d/'inputs.jsonl'
 meta.write_text(''.join(json.dumps(x)+'\n' for x in inputs))
 with tempfile.TemporaryDirectory() as temp:
  f=Path(temp)/'go'
  f.write_text('#!/bin/sh\n[ "$*" = "list -deps -json ./course" ] || exit 90\nexec /bin/cat "$FIXTURE_MANIFEST"\n')
  f.chmod(0o700)
  for mode in ('auto','packages','dfs','bundle'):
   subprocess.run([app,mode,d/mode],env=dict(PATH=temp,FIXTURE_MANIFEST=str(meta)),cwd=src,check=True)
   if case!='barrier':
    a={x.relative_to(d/mode):x.read_bytes() for x in (d/mode).rglob('*') if x.is_file()}
    b={x.relative_to(src.parent/mode):x.read_bytes() for x in (src.parent/mode).rglob('*') if x.is_file()}
    assert a==b,(case,mode)
   print(case,mode,'byte-identical' if case!='barrier' else 'model only')
