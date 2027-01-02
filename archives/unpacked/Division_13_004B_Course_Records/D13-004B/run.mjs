import {once} from 'node:events'
import {register} from 'node:module'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const native=read('j/prior/base/seed/native.txt','utf8').trimEnd().split('\n')
function expected(c,v){
 let txt=''
 for(let j=0;j<100;j++){
  const val=String((c-1)*100+j)+(j===0&&v===2?'edit':'')
  txt+=' ['+String(10*j).padStart(3,'0')+':'+sha(val)+']'
 }
 const a='base|shared|setM|setP|setZ'
 const lines=['Course '+c+' '+a,'Ready '+a+'|play|Z'+txt,'Ready '+a+'|play|Z|play|Z'+txt]
 if(c===1&&v===1)assert.deepEqual(lines,native)
 return lines
}
if(isMainThread){
 const [dir,file,delay='30000']=process.argv.slice(2),jobs=[]
 for(const base of ['/','/repo/'])for(const mode of ['catalog','route','commit','observe']){
  for(const size of (['route','commit'].includes(mode)?[1]:[1,100,10000])){
   const worker=new Worker(new URL(import.meta.url),{workerData:{mode,base,dir,size,delay:+delay}})
   jobs.push(once(worker,'message').then(([r])=>r))
  }
 }
 const rows=await Promise.all(jobs)
 writeFileSync(file,JSON.stringify({versions:process.versions,rows},null,2)+'\n')
 for(const r of rows)console.log(r.mode,r.base,r.size,r.outcomes.map(o=>o.verdict).join('/'),r.requests.length,r.total)
}else{
 register('./hooks.mjs',import.meta.url)
 const {mode,base,dir,size,delay}=workerData,root=dir+'/'+mode
 const host=new Worker(new URL('./serve.mjs',import.meta.url),{workerData:{base,root,size,mode}})
 const [prefix]=await once(host,'message')
 const network=fetch,play={},stop={},h1={},lessons=Array.from({length:100},()=>({})),listeners=new Set(),events=[],visits=[],taps=[],outcomes=[]
 let phase,dataset={},current='',aborted=false,clock=50,head='h1-1',rev=1
 const set=async(p,h=head,r=rev)=>{
  phase=p;head=h;rev=r;host.postMessage({phase,head,rev,dataset});await once(host,'message')
 }
 await set('open')
 globalThis.location=new URL(prefix+'course/1/')
 const html=await (await network(location)).text()
 dataset=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1)))
 const moduleURL=new URL(html.match(/src="([^"]+)"/)[1],location).href
 const out={set textContent(x){current=x;events.push({phase,course:dataset.course,revision:dataset.revision,head:x.split(' [')[0],hash:sha(x)})}}
 globalThis.document={querySelector:q=>({'meta[data-course]':{dataset},'h1':h1,'button':play,'#cancel':stop,'output':out})[q],querySelectorAll:q=>q==='ol li'?lessons:null}
 globalThis.history={pushState:(_a,_b,u)=>{assert(u.href.startsWith(prefix));globalThis.location=u;visits.push({phase,path:u.pathname})}}
 globalThis.addEventListener=(k,f)=>{assert.equal(k,'pagehide');listeners.add(f)}
 globalThis.removeEventListener=(k,f)=>{assert.equal(k,'pagehide');assert(listeners.delete(f))}
 const reached=Promise.withResolvers(),gate=Promise.withResolvers()
 const RealDate=Date
 globalThis.Date=class extends RealDate{static now(){return (1797757200+clock)*1000}}
 globalThis.fetch=async(u,o)=>{
  assert(u.href.startsWith(prefix))
  const hold=phase==='slow'&&u.href.endsWith('.txt'),cross=phase==='cross'&&u.href.endsWith('/course/1/')
  const r=await network(u,o)
  if(cross){const buf=await r.arrayBuffer();clock=340;return {status:r.status,headers:r.headers,arrayBuffer:async()=>buf}}
  if(!hold)return r
  const b=await r.arrayBuffer()
  reached.resolve();await gate.promise;aborted=o.signal.aborted
  return new Response(b)
 }
 globalThis.WebAssembly=undefined
 const proc=globalThis.process;globalThis.process=undefined
 let m
 try{m=await import(moduleURL)}finally{globalThis.process=proc}
 assert.equal(current,native[0]);assert.equal(listeners.size,1)
 await set('idle')
 const start=performance.now();await sleep(delay+10);const idleMs=performance.now()-start
 async function tap(p,a,b,i){
  await set(p)
  const t=performance.now()
  await play.onclick()
  const ms=performance.now()-t
  assert(!play.disabled&&stop.disabled&&listeners.size===1)
  const ok=expected(a,b)[i]===current
  taps.push({p,a,b,i,ms,ok,count:m.playCount(),hash:sha(current)})
  assert.equal(m.playCount(),taps.length)
  return ok
 }
 async function go(p,g,pinned,served=pinned){
  await set(p,'h'+g+'-'+pinned,served)
  const t=performance.now(),before=visits.length
  let verdict
  try{verdict=await m.visit(1)}catch(e){if(p!=='malformed')throw e;verdict=e.message}
  const ms=performance.now()-t
  if(verdict==='committed'){
   assert.equal(+dataset.revision,served);assert.equal(current,native[0])
   assert(lessons.every((l,i)=>l.textContent==='Lesson '+(i+1)+' in course 1'))
  }else if(p!=='slow')assert.equal(before,visits.length)
  outcomes.push({p,verdict,ms})
  return verdict
 }
 assert(await tap('cold',1,1,1));assert(await tap('coldRepeat',1,1,2))
 assert.equal(await go('select',1,1),'committed')
 assert(await tap('newVisit',1,1,1));assert(await tap('repeat',1,1,2))
 if(size===1){
  // The observer expects v2, but an unseen publication is invisible to the client.
  assert.equal(await go('unseen',1,1),'committed')
  assert(!await tap('staleOutput',1,2,1))
  assert.equal(await go('torn',2,2,1),'mismatch')
  await go('afterTorn',1,1)
  assert.equal(await go('repair',2,2),'committed')
  assert(await tap('afterRepair',1,2,1))
  await go('older',1,1)
  await go('conflict',2,1)
  assert.equal(await go('rollback',3,1),'committed')
  assert(await tap('rolledBack',1,1,1))
  const old=go('slow',4,2)
  await Promise.race([reached.promise,sleep(8000,null,{ref:false}).then(()=>{throw Error('hold timeout')})])
  assert.equal(await go('supersede',3,1),'committed')
  await set('release');gate.resolve()
  assert.equal(await old,'obsolete');assert(aborted)
  assert.equal(await go('again',3,1),'committed')
  clock=339
  await go('cross',5,2)
  await go('expired',5,2)
  clock=341
  assert.equal(await go('renew',6,2),'committed')
  assert(await tap('afterRenew',1,2,1))
  if(mode!=='catalog')await go('malformed',6,2)
  assert(await tap('stillUsable',1,2,2))
 }
 const total=m.playCount()
 await set('exit');m.unmount();assert.equal(listeners.size,0)
 await sleep(60);host.postMessage('done');const [requests]=await once(host,'message')
 parentPort.postMessage({mode,base,size,delay,idleMs,events,visits,taps,outcomes,total,requests,aborted})
}
