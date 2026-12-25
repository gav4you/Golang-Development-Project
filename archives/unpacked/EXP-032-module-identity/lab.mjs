import {readFileSync as read,writeFileSync as write,mkdtempSync,mkdirSync as mkdir,cpSync,rmSync,symlinkSync,linkSync,statSync,realpathSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve,relative,dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const preserve=process.execArgv.includes('--preserve-symlinks')
const out=resolve(process.argv[2],preserve?'preserve':'default')
mkdir(out,{recursive:true})
delete process.env.DEBUG
assert.equal(typeof localStorage,'undefined')
const layouts=['shared','copies','hard','alias','sharedChild','aliasWithLocalChild','linkedChild']
const modes=['duplicate','digest','inode','alwaysReal','perCaller','split']
const root=mkdtempSync(join(tmpdir(),'forx-'))
const rows=[]
function probe(load){
 const a=load(0), b=load(1)
 const same=a===b,child=a.humanize===b.humanize
 a.enable('course:a')
 const afterA=[a.enabled('course:a'),b.enabled('course:a')]
 b.enable('course:b')
 const afterB=[a.enabled('course:a'),b.enabled('course:b')]
 return {same,child,afterA,afterB,repeated:a===load(0)&&b===load(1),duration:a.humanize(2000)}
}
function fixture(kind){
 const dir=join(root,kind)
 const common=join(dir,'node_modules'), hosts=['A','B'].map(n=>join(dir,n,'node_modules'))
 for(const d of [common,...hosts])mkdir(d,{recursive:true})
 const copy=(d,n)=>cpSync(resolve('vendor',n),join(d,n),{recursive:true})
 if(kind==='shared'){copy(common,'debug');copy(common,'ms')}
 else {
  if(kind==='sharedChild')copy(common,'ms')
  for(const n of ['debug','ms']){
   if(n==='ms'&&kind==='sharedChild')continue
   copy(hosts[0],n)
   const a=join(hosts[0],n),b=join(hosts[1],n)
   if(kind==='hard'){
    mkdir(b);if(n==='debug')mkdir(join(b,'src'))
    for(const f of n==='debug'?['LICENSE','package.json','src/index.js','src/node.js','src/browser.js','src/common.js']:['index.js','package.json','license.md'])linkSync(join(a,f),join(b,f))
   }else if(kind==='alias'||kind==='aliasWithLocalChild'&&n==='debug'||kind==='linkedChild'&&n==='ms')symlinkSync(a,b,'dir')
   else copy(hosts[1],n)
  }
 }
 const consumers=hosts.map(d=>createRequire(join(dirname(d),'app.cjs')))
 const oracle=probe(i=>consumers[i]('debug/src/browser.js'))
 const paths=consumers.map(c=>{
  const entry=c.resolve('debug/src/browser.js'),helper=createRequire(entry).resolve('./common')
  return [entry,helper,createRequire(helper).resolve('ms')].map(x=>relative(dir,x))
 })
 // Closed graph with the three reviewed dependency edges. Independent of require.resolve.
 function locate(start,file){
  for(let d=start;d.startsWith(dir);d=dirname(d)){
   const p=join(d,'node_modules',file)
   if(existsSync(p))return p
  }
  throw Error(file)
 }
 function graph(mode){
  const keys=new Map(),sources=new Map(),factories=[],instances=[]
  const own=path=>preserve?path:realpathSync(path)
  const entry=hosts.map((h,caller)=>{
   function add(raw,which){
    const p=own(raw),content=read(p,'utf8'),hash=sha(content),st=statSync(p)
    const key=mode==='digest'?hash:mode==='inode'?st.dev+':'+st.ino:mode==='alwaysReal'?realpathSync(p):mode==='perCaller'?caller+':'+p:p
    if(keys.has(key))return keys.get(key)
    const id=instances.length
    keys.set(key,id)
    const source=mode==='duplicate'?p:hash
    if(!sources.has(source)){
     sources.set(source,factories.length)
     factories.push('function(module,exports,require){\n'+content+'\n}')
    }
    const deps={}
    instances.push([sources.get(source),deps])
    if(which===0)deps['./common']=add(join(dirname(p),'common.js'),1)
    if(which===1)deps.ms=add(locate(dirname(p),'ms/index.js'),2)
    return id
   }
   return add(locate(dirname(h),'debug/src/browser.js'),0)
  })
  // Generated classic JS has no dependency on the host's module loader.
  const js='(function(){const factories=['+factories.join(',')+'], slots='+JSON.stringify(instances)+', roots='+JSON.stringify(entry)+', cache=[]; function get(i){if(cache[i])return cache[i].exports;const [f,deps]=slots[i],m=cache[i]={exports:{}};try{factories[f].call(m.exports,m,m.exports,k=>{if(!Object.hasOwn(deps,k))throw Error(k);return get(deps[k])});return m.exports}catch(e){delete cache[i];throw e}}return i=>get(roots[i])})()'
  const result=probe(runInNewContext(js,{WebAssembly:undefined},{contextCodeGeneration:{strings:false,wasm:false}}))
  const ok=JSON.stringify(result)===JSON.stringify(oracle)
  if(mode==='split'||mode==='duplicate')assert.equal(ok,true)
  const file=kind+'-'+mode+'.js'
  write(join(out,file),js)
  return {mode,ok,result,slots:instances.length,factories:factories.length,decoded:Buffer.byteLength(js),gzip:gzipSync(js,{level:9}).length,sha256:sha(js),file}
 }
 rows.push({kind,paths,oracle,arms:modes.map(graph)})
}
try{for(const kind of layouts)fixture(kind)}finally{rmSync(root,{recursive:true,force:true})}
write(join(out,'results.json'),JSON.stringify({node:process.version,v8:process.versions.v8,zlib:process.versions.zlib,preserve,rows},null,2)+'\n')
write(join(out,'probe.js'),'('+probe.toString()+')')
for(const mode of modes)console.log(preserve,mode,rows.filter(r=>!r.arms.find(x=>x.mode===mode).ok).map(r=>r.kind))
