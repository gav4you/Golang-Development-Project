import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const dir=process.argv[2]
mkdirSync(dir)
const sha=x=>createHash('sha256').update(x).digest('hex')
const str=f=>read((f.startsWith('archive/')?'n/':'')+f,'utf8')
const pin=JSON.parse(str('raw/profiles.json'))
const hash=str('preview/shared/public/course/1/index.html').match(/data-cues="([^"]+)"/)[1]
const body=read('preview/shared/public/cues-'+hash+'.bin')
assert.equal(sha(body),hash)
const origin='http://127.0.0.1:8765/'
const worker=new Worker(new URL('./observer.mjs',import.meta.url))
async function next(kind){
 const [m]=await once(worker,'message')
 assert.equal(m.event,kind,m.error);return m
}
function request(cmd,kind,args={}){
 const waiting=next(kind)
 worker.postMessage({cmd,...args})
 return waiting
}
function spans(src){
 const out=[]
 src.split('\n').forEach((line,i)=>{
  if(!/^\s*state\s*=\s*state\s*\+\s*\(?["']\|(set|play)/.test(line))return
  out.push({lo:[i,line.indexOf('state')],hi:[i,line.indexOf(';')+1],kind:line.includes('|play')?'play':'set'})
 })
 assert.equal(out.filter(t=>t.kind==='play').length,1)
 return out
}
async function execute(src,steps,name,slot,app){
 const lines=[],print=(...a)=>lines.push(a.join(' ')),play={},output={}
 let gets=0
 const ctx=vm.createContext({console:{log:print,warn:print,error:print},WebAssembly:undefined,TextEncoder,TextDecoder,performance,setTimeout,clearTimeout,queueMicrotask,crypto,URL,btoa,AbortController,
 ...(app?{process:{env:{},on(){},once(){}},addEventListener(){},removeEventListener(){},
 location:new URL('course/1/',origin),
 document:{querySelector:q=>({button:play,'#cancel':{},output,'meta[data-course]':{dataset:{course:'1',revision:'1',steps,cues:hash}}})[q]},
 fetch:async u=>{gets++;assert.equal(u.href,origin+'cues-'+hash+'.bin');return new Response(body)}}:{})})
 vm.runInContext('globalThis.window=globalThis',ctx)
 const identifier='file:///d13-local/'+name+'-'+slot+'.mjs'
 const pending=next('parsed')
 const mod=new vm.SourceTextModule(src,{context:ctx,identifier,initializeImportMeta:m=>m.url=origin+'entry.js'})
 await mod.link(()=>{throw Error('import')})
 assert.equal((await pending).url,identifier)
 if(slot!=='plain')await request('arm','armed',{slot,targets:spans(src)})
 await mod.evaluate({timeout:10000})
 if(app){
  lines.push(output.textContent)
  for(let i=0;i<2;i++){await play.onclick({currentTarget:play});lines.push(output.textContent)}
  assert.equal(gets,1)
 }
 assert.equal(lines.length,3)
 const trace=slot==='plain'?null:await request('end','ended')
 return {text:lines.join('\n')+'\n',trace,mod}
}
await next('ready')
try{
 for(const [fixture,steps] of [['order','MZ'],['override','MPZ'],['unordered','ZM']]){
  const native=str('archive/'+fixture+'/native.txt')
  for(const arm of (fixture==='unordered'?['div13','gopher']:['div13','gopher','exact','shared','var'])){
   const name=fixture+'-'+arm,app=!['div13','gopher'].includes(arm)
   const key=arm==='exact'?steps:'shared'
   const path=app?'preview/'+(arm==='exact'?'exact':'shared')+'/public/course-'+pin.codes[key][0]+'.js':'archive/'+fixture+'/'+arm+'.js'
   let src=str(path)
   if(app)assert.equal(sha(src),pin.codes[key][0])
   if(arm==='var')src=src.replace('for(const label of steps)','for(var label of steps)')
   const plain=await execute(src,steps,name,'plain',app)
   assert.equal(plain.text===native,fixture!=='unordered')
   const refs=[]
   for(const slot of ['a','b','c']){
    const run=await execute(src,steps,name,slot,app)
    assert.equal(run.text,plain.text)
    if(refs.length)assert.deepEqual(run.trace,refs[0].trace)
    refs.push(run)
   }
   const {results}=await request('probe','results')
   const trace=refs[0].trace
   let state='base|shared'
   const expected=[state,...[...steps].map(x=>state+='|set'+x),state+'|play|'+steps.at(-1)]
   assert.deepEqual(trace.hits.map(h=>h.state),expected)
   assert.equal(trace.count,steps.length)
   const start=state+'|play|'+steps.at(-1)+'|play|'+steps.at(-1)
   let live=start
   const oracle=[...steps].map(x=>live+='|'+x)
   for(const [i,r] of results.entries()){
    assert.deepEqual(r.initial,[start,start])
    r.observations.forEach(({returned,intended,peer},j)=>{
     assert.equal(returned===oracle[j],arm!=='var')
     assert.equal(i?peer:intended,returned)
     assert.equal(i?intended:peer,start)
    })
   }
   const row={name,path,source:sha(src),plain:sha(plain.text),native:sha(native),trace,oracle,local:results[0],crossed:results[1]}
   write(dir+'/'+name+'.json',JSON.stringify(row,null,1)+'\n')
   console.log(name,trace.count,plain.text===native,results[0].observations.map(x=>x.returned.at(-1)).join(''))
  }
 }
}finally{await worker.terminate()}
