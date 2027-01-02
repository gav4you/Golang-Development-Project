import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {SourceMap} from 'node:module'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const out=process.argv[2];mkdirSync(out)
const sha=b=>createHash('sha256').update(b).digest('hex')
const mod={exports:{}}
new Function('exports','module',process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'])(mod.exports,mod)
const acorn=mod.exports,opts={sourceType:'module',ecmaVersion:'latest',locations:true}
const parse=s=>acorn.parse(s,opts)
const pos=x=>[x.line-1,x.column]
const ast=s=>JSON.stringify(parse(s),(k,v)=>['loc','start','end'].includes(k)?undefined:typeof v==='bigint'?String(v):v)
function compact(s){
 let x='',last=0
 for(const t of acorn.tokenizer(s,opts)){
  if(t.start>last)x+=' '
  x+=s.slice(t.start,t.end);last=t.end
 }
 assert.equal(ast(s)===ast(x),true,'changed syntax tree')
 assert(!x.includes('\n'))
 return x
}
write(out+'/versions.json',JSON.stringify({node:process.version,v8:process.versions.v8,acorn:acorn.version,os:process.platform,arch:process.arch})+'\n')
const worker=new Worker(new URL('./observer.mjs',import.meta.url))
async function next(kind){
 const [m]=await once(worker,'message')
 assert.equal(m.event,kind,m.error);return m
}
await next('ready')
async function run(name,src,probes,policy,expected){
 const stdout=[],print=x=>stdout.push(String(x))
 const context=vm.createContext({console:{log:print,error:print},TextDecoder,TextEncoder,performance,WebAssembly:undefined,setTimeout,clearTimeout,queueMicrotask})
 const identifier='file:///lab47/'+name+'-'+policy+'.mjs'
 const pending=next('parsed')
 const module=new vm.SourceTextModule(src,{identifier,context})
 await module.link(()=>{throw Error('unexpected import')})
 assert.equal((await pending).url,identifier)
 const ready=next('armed')
 worker.postMessage({probes,policy,state:!!expected,lengths:src.split('\n').map(s=>s.length),end:pos(parse(src).loc.end)})
 await ready
 await module.evaluate({timeout:20000})
 const done=next('results')
 worker.postMessage({cmd:'done'})
 const {records,pauses}=await done
 if(policy==='scan')assert.equal(stdout.length,0)
 else if(expected)assert.deepEqual(stdout,expected)
 else assert.equal(stdout.length,224)
 if(name.endsWith('-A')){
  const m=new SourceMap(JSON.parse(read('seed/'+name+'/safe.map')))
  for(const hit of pauses){
   const e=m.findEntry(...hit.at)
   hit.mapped=e.originalSource?[e.originalSource,e.originalLine,e.originalColumn]:null
  }
 }
 const row={name,policy,length:src.length,sha:sha(src),records,pauses}
 write(out+'/'+name+'-'+policy+'.json',JSON.stringify(row,null,1)+'\n')
 console.log(name,policy,records.length,pauses.length,records.filter(r=>r.error).length,pauses.filter(r=>r.failure).length)
}
function registry(src,folder){
 const targets=[]
 for(const f of parse(src).body){
  const fn=f.id?.name
  if(f.type!=='FunctionDeclaration'||!['$init1','InstallM','InstallP','InstallZ','CountPlay','zeta'].includes(fn))continue
  const path='registry/'+(['$init1','CountPlay'].includes(fn)?'r':'callback')+'.go'
  const go=read('seed/'+folder+'/src/'+path,'utf8').split('\n')
  const line=go.findIndex(x=>x.startsWith('func '+(fn==='$init1'?'init':fn)+'('))
  assert(line>=0)
  for(const st of f.body.body){
   const e=st.expression
   if(e?.type!=='AssignmentExpression')continue
   const field=e.left.name
   const col=go[line].indexOf(field==='state'?'state +=':'handler =')
   assert(col>=0)
   targets.push({id:fn+'.'+field,go:[path,line,col],fn,lo:pos(st.loc.start),hi:pos(st.loc.end),rhs:pos(e.right.loc.start)})
  }
 }
 assert.equal(targets.length,folder==='order'?7:9)
 return targets
}
function mapped(src,k){
 const maps=['safe','full'].map(n=>new SourceMap(JSON.parse(read('seed/'+k+'/'+n+'.map'))))
 const probes=[]
 for(const st of parse(src).body){
  const args=st.expression?.arguments
  if(!args||args[1]?.type!=='NewExpression')continue
  const exp=args[1],lo=pos(exp.loc.start),hi=pos(exp.loc.end),rhs=pos(exp.callee.loc.start)
  const entries=maps.flatMap(m=>[lo,rhs].map(x=>m.findEntry(...x)))
  const locations=entries.map(e=>[e.originalSource,e.originalLine,e.originalColumn])
  assert(locations.every(p=>JSON.stringify(p)===JSON.stringify(locations[0])))
  if(locations[0][0])probes.push({id:args[0].value,go:locations[0],lo,hi,rhs})
 }
 assert.equal(probes.length,112)
 return probes
}
try{
 for(const k of ['order','override']){
  const input=read('seed/'+k+'/div13.js','utf8')
  const expected=read('seed/'+k+'/native.txt','utf8').trimEnd().split('\n')
  for(const [layout,src] of [['original',input],['compact',compact(input)]]){
   const targets=registry(src,k)
   for(const p of ['token','range','line'])await run(k+'-'+layout,src,targets,p,expected)
  }
 }
 for(const k of ['sync-A','async-A']){
  const src=read('seed/'+k+'/app.mjs','utf8')
  const probes=mapped(src,k)
  for(const p of ['token','range'])await run(k,src,probes,p,null)
 }
 for(const n of [998,999,1000,1001,2003]){
  const text='let n=0;'+'n++;'.repeat(n)+'/*noop*/'
  const stop=text.length-8
  await run('limit'+n,text,[
   {id:'multiple',lo:[0,8],hi:[0,16]},
   {id:'empty',lo:[0,stop],hi:[0,text.length]},
   {id:'one',lo:[0,stop-4],hi:[0,stop]}
  ],'scan',null)
 }
}finally{worker.postMessage({cmd:'exit'})}
