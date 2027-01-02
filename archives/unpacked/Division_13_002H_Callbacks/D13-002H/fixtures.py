"""Generate matched Go sources and hand-edited JS twins. Never label these new JS compiler outputs."""
from pathlib import Path
import json,shutil,hashlib,sys
root=Path(sys.argv[1]);root.mkdir()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
js=Path('seed/div13.js').read_text()
assert sha(js)=='0e05a2d4122ce56abfa36fcef1d6d43447989f293691aaaf9dc38063d2b33761'
original=Path('seed/native.txt').read_text()
assert sha(original)=='0e8638ce661b77f874b7b426360a8b7154f00d0373da28104d486d3917fbb5ad'
assert all(Path('seed/native'+v+'.txt').read_text()==original for v in ['21','27'])
g=Path('seed/src/course/course.go').read_text()
rows={}
def add(name,depth,kind='pure'):
 names=['prepared'+str(i) for i in range(depth)]
 prev='player.Start'
 go=[];model=[]
 for n in names:
  go.append('var '+n+' = '+prev)
  model.append('var '+n+' = '+prev.replace('player.','')+';')
  prev=n
 call=prev+'()'
 if kind=='init':
  go.append('func init() { '+call+' }');model.append(call+';')
 if kind=='helper':
  go+=['func fire() { '+call+' }','func init() { fire() }']
  model+=['function fire() { '+call+'; }','fire();']
 if kind=='open':
  pass
 if kind=='global':
  go.append('var warm = '+call);model.append('var warm = '+call+';')
 if kind=='replace':
  go.append('func init() { '+prev+' = registry.Trace }');model.append(prev+' = Trace;')
 if kind=='escape':
  go.append('var Saved = '+prev);model.append('var Saved = '+prev+';')
 if kind=='local':
  go.append('func init() { f := '+prev+'; f() }');model.append('(()=>{const f = '+prev+'; f();})();')
 if kind=='comment':
  go.append('// prepared0() and player.Start() in comments do not execute')
  model.append('// prepared0() and Start() in comments do not execute')
 src=g.replace('return player.Start()', 'return '+call)
 if kind=='open':src=src.replace('func Open() string {','func Open() string { '+call+';')
 if go:src+='\n'+'\n'.join(go)+'\n'
 code=js.replace('  return Start();','  return '+call.replace('player.','')+';')
 if kind=='open':code=code.replace('function Open() {','function Open() {\n  '+call+';')
 if model:code=code.replace('// example.org/div13/course.ts\n','// example.org/div13/course.ts\n'+'\n'.join(model)+'\n')
 d=root/name;shutil.copytree('seed/src',d/'src')
 (d/'src/course/course.go').write_text(src)
 (d/'twin.js').write_text(code)
 calls=kind in ('init','helper','open','global','local')
 expected=original
 if calls:expected=expected.replace('setZ','setZ|play|Z')
 if kind=='replace':
  line=original.splitlines()[0];expected=line+'\n'+(line[9:]+'\n')*2
 assert len(expected.splitlines())==3
 (d/'expected.txt').write_text(expected)
 rows[name]=dict(depth=depth,kind=kind,policy='split' if kind in ('pure','comment') else 'bundle',invokedBeforeTap=calls,go=sha(src),js=sha(code),expected=sha(expected))
add('direct',0)
for n in [1,2,8]:
 for k in ['pure','init','helper','open','global','replace','escape','local','comment']:add(k+str(n),n,k)
(root/'cases.json').write_text(json.dumps(rows,indent=2)+'\n')
