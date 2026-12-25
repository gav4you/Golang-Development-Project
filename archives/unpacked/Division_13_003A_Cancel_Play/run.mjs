import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {SourceTextModule,createContext} from 'node:vm'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const sha=b=>createHash('sha256').update(b).digest('hex')
const expected=read('native.txt','utf8').trimEnd().split('\n')
const idle=Number(process.argv[2]??30000)
const prefix=Number(process.argv[3]??256)
const modes=['old','paint','token','data']
async function visit(base,mode,test){
 const hits=[],events=[],ui=[],first=Promise.withResolvers(),release=Promise.withResolvers(),closed=Promise.withResolvers()
 const pending=test==='leave'||test==='replace'
 let phase='open',count=0,origin
 const srv=createServer(async(req,res)=>{
  assert.ok(req.url.startsWith(base)&&!req.url.includes('..'))
  const name=req.url.slice(base.length),lazy=/^(action-|cues-)/.test(name)
  const bad=test==='damaged'&&lazy&&!count
  const b=read('site/'+mode+'/'+name)
  if(bad)b[b.length-3]^=1
  const z=gzipSync(b,{level:9})
  const gated=lazy&&count===0&&pending
  if(lazy)count++
  const row={phase,path:req.url,why:lazy?'Play':name.endsWith('html')?'navigation':'entry',sha256:sha(b),decoded:b.length,gzip:z.length,sent:0,damaged:bad}
  hits.push(row)
  res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':name.endsWith('.txt')?'text/plain':'text/html','Content-Encoding':'gzip','Content-Length':z.length,'Cache-Control':'no-store','Connection':'close'})
  if(gated){
   res.on('close',()=>closed.resolve('close'))
   res.write(z.subarray(0,prefix),()=>first.resolve())
   row.sent=prefix
   await release.promise
   if(res.destroyed)return
  }
  res.end(z.subarray(row.sent));row.sent=z.length
 })
 srv.listen(0,'127.0.0.1');await once(srv,'listening')
 try{
 origin='http://127.0.0.1:'+srv.address().port
 const play={disabled:true},cancel={disabled:true},output={set textContent(s){ui.push({phase,hash:sha(s),head:s.split(' [')[0],ref:expected.indexOf(s)})}}
 const listeners={}
 function fetchLocal(u,o){assert.equal(new URL(u).origin,origin);return fetch(u,o)}
 const context=createContext({WebAssembly:undefined,URL,AbortController,TextDecoder,fetch:fetchLocal,document:{querySelector:q=>({'button':play,'output':output,'#cancel':cancel})[q]},addEventListener:(k,f)=>{listeners[k]=f}},{codeGeneration:{strings:false,wasm:false}})
 const cache=new Map()
 function load(url){
  if(!cache.has(url))cache.set(url,(async()=>{
   const res=await fetchLocal(url);assert.equal(res.status,200)
   const m=new SourceTextModule(await res.text(),{identifier:url,context,initializeImportMeta:m=>{m.url=url},importModuleDynamically:(s,ref)=>load(new URL(s,ref.identifier).href)})
   await m.link(()=>{throw Error('unexpected static import')});await m.evaluate();return m
  })())
  return cache.get(url)
 }
 const url=origin+base+'course/1/index.html'
 const html=await (await fetchLocal(url)).text()
 await load(new URL(html.match(/src="([^"]+)"/)[1],url).href)
 assert.equal(ui[0].ref,0);assert.equal(play.disabled,false)
 phase='idle';const start=performance.now();await sleep(idle+3);const wait=performance.now()-start
 const click=async()=>{assert.equal(play.disabled,false);const t=performance.now();await play.onclick();return performance.now()-t}
 phase='first';const call=click()
 let sentAfterCancel=null,closeSignal=null,staleWrites=null,firstMs=null
 if(pending){
  await first.promise;assert.equal(play.disabled,true)
  phase='cancel'
  if(test==='leave')listeners.pagehide?.({persisted:true})
  else {assert.equal(cancel.disabled,false);cancel.onclick()}
  const retry=test==='replace'?click():null
  closeSignal=await Promise.race([closed.promise,sleep(120,'deadline')])
  release.resolve()
  await call
  if(retry)await retry
  sentAfterCancel=hits[2].sent-prefix
  staleWrites=ui.length-1-(retry?1:0)
  if(test==='leave'){phase='return';listeners.pageshow?.({persisted:true});await click()}
 }else{
  const duration=await call
  if(test==='normal')firstMs=duration
  else {assert.match(ui.at(-1).head,/Unable/);phase='retry';await click()}
 }
 const valid=ui.at(-1).ref===1&&play.disabled===false
 if(test==='normal'){phase='repeat';await click();assert.equal(ui.at(-1).ref,2)}
 assert.equal(valid,!pending||mode==='token'||mode==='data')
 if(pending)assert.equal(staleWrites,mode==='old'?1:0)
 if(pending&&mode==='data')assert.equal(closeSignal,'close')
 assert.equal(hits.filter(h=>h.phase==='idle'||h.phase==='repeat').length,0)
 assert.equal(hits.length,(mode==='data'&&test!=='normal')?4:3)
 return {base,mode,test,wait,firstMs,closeSignal,staleWrites,sentAfterCancel,valid,hits,ui}
 }finally{release.resolve();srv.close();srv.closeAllConnections()}
}
const tasks=[]
for(const base of ['/','/repo/'])for(const mode of modes)for(const test of ['normal','leave','replace','damaged']){
 if(test==='replace'&&mode==='old'||test==='damaged'&&mode!=='data')continue
 tasks.push(visit(base,mode,test))
}
console.log(JSON.stringify({node:process.version,zlib:process.versions.zlib,prefix,idle,visits:await Promise.all(tasks)},null,2))
