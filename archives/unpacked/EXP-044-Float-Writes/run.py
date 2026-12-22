import json,sys,subprocess,hashlib
from pathlib import Path as P
import engine
out=P(sys.argv[1])
src=P('bridge.js').read_text()
# Schedule controls keep identical scalar conversion.
cut=src.index('  const p=Math.min')
def change(name,tail):
 return src[src.index('function compact'):cut].replace('compact(',name+'(')+tail+'}\n'
controls=change('forward','for(let i=0;i<n;i++)write(i);')+change('backward','for(let i=n-1;i>=0;i--)write(i);')
controls+="""
function snapshot(b,s,t,n,sign,mode){
 const a=b.slice(s,s+8*n);compact(a,0,0,n,sign,mode);
 new Uint8Array(b,t,4*n).set(new Uint8Array(a,0,4*n));
}
const $R={},fround=Math.fround,word=new DataView(new ArrayBuffer(4));
function Float32bits(x){word.setFloat32(0,x,true);return word.getUint32(0,true)}
"""+P('seed/goesm.txt').read_text()+P('test.js').read_text()
def node(js):
 return json.loads(subprocess.check_output(['node','--input-type=commonjs'],input=('globalThis.WebAssembly=undefined;console.log(JSON.stringify('+js+'))').encode(),timeout=60))
result={}
for name,go in [('v8',node),('jsc',engine.run)]:
 for variant in ['bridge.js','short.js']:
  code= P(variant).read_text()+ '\n'+controls
  def run(expr,sign=True):
   return go('(()=>{const SIGN='+str(sign).lower()+';'+code+'\nreturn '+expr+'})()')
  r=dict(bounds=run("bounds()"),example=run("example()"))
  for file in ['oldS','oldU','newS','newU']:
   b=(out/file).read_bytes().hex()
   r[file]=run('numeric("'+b+'",SIGN)',file.endswith('S'))
   if file.startswith('new'):r['layouts'+file[-1]]=run('overlap("'+b[:8192*32]+'")',file.endswith('S'))
   if file.startswith("new"):r["grid"+file[-1]]=run('grid("'+b[:8192*32]+'")',file.endswith("S"))
  result[name+'-'+variant]=r
  print(name,variant,r['bounds'],r['newS'],{k:v for k,v in r['layoutsS'].items() if k!='first'},flush=True)
  (out/'results.json').write_text(json.dumps(result,indent=1)+'\n')
print(engine.version)
