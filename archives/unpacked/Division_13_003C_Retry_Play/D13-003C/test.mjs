import {Worker} from 'node:worker_threads'
import {register} from 'node:module'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,brotliCompressSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const sha=b=>createHash('sha256').update(b).digest('hex')
const [out,wait='30000',arm='pair']=process.argv.slice(2)
const expected=read('seed/native.txt','utf8').trimEnd().split('\n')
const versions=process.versions
const worker=new Worker(new URL('./server.mjs',import.meta.url)),callbacks=[]
worker.on('message',m=>callbacks[m.id](m))
register('./hooks.mjs',import.meta.url)
const rows=[]
async function open(mode,base,fault){
 const root='sites/'+mode+'/',files=JSON.parse(read(root+'report.json'))
 let phase='open'
 const row={mode,base,fault,hits:[],ui:[],taps:[],sizes:{}}
 const data={}
 for(const [key,file] of Object.entries(files)){
  const b=data[key]=read(root+'public/'+key)
  assert.equal(sha(b),file.sha256)
  row.sizes[key]={raw:b.length,gz:gzipSync(b,{level:9}).length,br:brotliCompressSync(b).length,why:file.why}
 }
 const seen=Promise.withResolvers()
 const id=rows.length,ready=Promise.withResolvers(),ended=Promise.withResolvers()
 const names=['open','idle','first','second','cancel','repeat','tail','end']
 const flags=new Int32Array(new SharedArrayBuffer(4))
 function set(p){phase=p;Atomics.store(flags,0,names.indexOf(p))}
 callbacks[id]=m=>m.seen?seen.resolve():m.hits?ended.resolve(m.hits):ready.resolve(m.port)
 worker.postMessage({id,mode,base,fault,files,names,flags})
 const port=await ready.promise
 const url='http://127.0.0.1:'+port+base+'course/1/'
 let hide
 const play={disabled:true},stop={disabled:true},output={set textContent(v){row.ui.push({phase,head:v.split(' [')[0].slice(0,100),sha256:sha(v),match:expected.indexOf(v)})}}
 globalThis.document={querySelector:q=>({'button':play,'#cancel':stop,output})[q]}
 globalThis.addEventListener=(n,f)=>{assert.equal(n,'pagehide');hide=f}
 const html=await (await fetch(url)).text()
 if(globalThis.WebAssembly)Object.defineProperty(globalThis,"WebAssembly",{value:undefined})
 assert.equal(html.split('<li>').length,101)
 if(mode==='map'){
  const rule=JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]).integrity
  const [[ref,sri]]=Object.entries(rule)
  assert.equal(Object.keys(rule).length,1)
  const target=new URL(ref,url)
  assert.equal(target.pathname,base+Object.keys(files).find(k=>k.startsWith('action-')))
  register('./rule.mjs?'+port,{parentURL:import.meta.url,data:{target:target.href,sri}})
 }
 const host=globalThis.process;globalThis.process=undefined;try{await import(new URL(html.match(/src="([^"]+)"/)[1],url))}finally{globalThis.process=host}
 assert.equal(row.ui[0].match,0);assert(!play.disabled&&stop.disabled&&hide)

 set('idle')
 const t0=performance.now()
 rows.push(row)
 return async()=>{
  await sleep(Math.max(0,Number(wait)-(performance.now()-t0))+6)
  row.idleMs=performance.now()-t0
  assert(row.idleMs>=Number(wait))
  const tap=async p=>{
   set(p);const t=performance.now(),n=row.ui.length
   const pending=play.onclick()
   if(p==='cancel'){
    if(mode==="packed")await seen.promise
    row.cancelActive=!stop.disabled
    hide()
    assert(!play.disabled&&stop.disabled)
    await sleep(60)
   }
   await pending
   const ms=performance.now()-t
   assert(!play.disabled&&stop.disabled)
   row.taps.push({phase,ms,display:n===row.ui.length?null:row.ui.at(-1).match})
  }
  if(fault==='cancel'){await tap('cancel');assert.equal(row.ui.length,1)}
  await tap('first')
  await tap('second')
  if(row.taps.at(-1).display===1)await tap('repeat')
  set('tail');await sleep(70);set('end');row.hits=await ended.promise
 }
}
try{
 const runs=[]
 for(const base of ['/','/repo/'])for(const fault of ['clean','503','short','changed','gone','cancel'])for(const mode of (arm==='map'?['map']:['module','packed']))runs.push(await open(mode,base,fault))
 for(const run of runs)await run()
 writeFileSync(out,JSON.stringify({versions,wait:Number(wait),rows},null,2)+'\n')
 for(const r of rows)console.log(r.base,r.mode,r.fault,r.hits.map(x=>x.phase).join(','),r.ui.map(x=>x.match).join(','),r.hits.reduce((n,h)=>n+h.written,0))
}finally{await worker.terminate()}
