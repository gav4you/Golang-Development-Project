"""Test-only mirror over the exact prior fixture output, not a JS parser."""
from pathlib import Path
import hashlib, json, gzip, sys
def sha(b):return hashlib.sha256(b).hexdigest()
def emit(case,mode):
 d=Path('inputs')/case/'auto'
 report=json.loads((d/'report.json').read_text())
 for n,m in report['assets'].items():assert sha((d/n).read_bytes())==m['sha256']
 core=(d/'course.js').read_text()
 html=(d/'course/1/index.html').read_text()
 a=(d/'action.js').read_text() if report['split'] else ''
 if mode=='query':
  name='course.js?v='+case; act='action.js'
 elif mode=='pair':
  group=sha((sha(core.encode())+sha(a.encode())).encode())
  name=group+'/course.js';act=group+'/action.js'
 elif mode=='leaf':
  if a:
   assert sha(a.encode())=='8a93987784948e4219fcdb3de5a5bf6f569efe5604b49c59d25c6f7650817a65'
   a='export function run(g0,g1){\n'+a.split('\n',1)[1].replace('export function g15','function g15')+'return g15();}\n'
   act='action-'+sha(a.encode())+'.js'
   assert core.count("import('./action.js')).g15()")==1
   core=core.replace("import('./action.js')).g15()","import('./"+act+"')).run(g0,g1)")
   core=''.join(x for x in core.splitlines(True) if not x.startswith('export {'))
  name='course-'+sha(core.encode())+'.js'
 else:raise ValueError(mode)
 files={name:core,'course/1/index.html':html.replace('../../course.js','../../'+name)}
 if a:files[act]=a
 return files
if __name__=='__main__':
 out=Path(sys.argv[1]);out.mkdir()
 for case in ['order','barrier','override']:
  for mode in ['query','pair','leaf']:
   for n,s in emit(case,mode).items():
    p=out/case/mode/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)
