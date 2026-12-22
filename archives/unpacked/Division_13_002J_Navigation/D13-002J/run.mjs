import {once} from 'node:events'
import {register} from 'node:module'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const native=read('prior/base/seed/native.txt','utf8').trimEnd().split('\n')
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
 const [file,delay='30000']=process.argv.slice(2),jobs=[]
 for(const base of ['/','/repo/'])for(const mode of ['abort','ticket','digest','both']){
  const worker=new Worker(new URL(import.meta.url),{workerData:{mode,base,delay:+delay}})
  jobs.push(once(worker,'message').then(([r])=>r))
 }
 const rows=await Promise.all(jobs)
 writeFileSync(file,JSON.stringify({versions:process.versions,rows},null,2)+'\n')
 for(const r of rows)console.log(r.mode,r.base,r.late,r.repeat,r.stale,r.recovery,r.rollback,r.changed,r.requests.length,r.opens,r.total)
}else{
 register('./hooks.mjs',import.meta.url)
 const {mode,base,delay}=workerData,root='site/'+mode
 const pins=JSON.parse(read('site/pins.json'))[mode]
 const host=new Worker(new URL('./serve.mjs',import.meta.url),{workerData:{base,root}})
 const [prefix]=await once(host,'message')
 const network=fetch,play={},stop={},h1={},lessons=Array.from({length:100},()=>({})),listeners=new Set(),events=[],visits=[],taps=[]
 let phase='open',c=1,v=1,dataset={},current='',n=0,aborted=false
 const set=async (p,a=+dataset.course||1,b=+dataset.revision||1)=>{
  phase=p;c=a;v=b;host.postMessage({phase,n:++n,c,v,dataset});await once(host,'message')
 }
 await set('open')
 globalThis.location=new URL(prefix+'course/1/')
 const html=await (await network(location)).text()
 assert.equal(sha(html),pins['1-1'])
 dataset=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1)))
 const moduleURL=new URL(html.match(/src="([^"]+)"/)[1],location).href
 const out={set textContent(x){current=x;events.push({phase,course:dataset.course,revision:dataset.revision,head:x.split(' [')[0],hash:sha(x)})}}
 globalThis.document={querySelector:q=>({'meta[data-course]':{dataset},'h1':h1,'button':play,'#cancel':stop,'output':out})[q],querySelectorAll:q=>q==='ol li'?lessons:null}
 globalThis.history={pushState:(_a,_b,u)=>{assert(u.href.startsWith(prefix));globalThis.location=u;visits.push({phase,path:u.pathname})}}
 globalThis.addEventListener=(k,f)=>{assert.equal(k,'pagehide');listeners.add(f)}
 globalThis.removeEventListener=(k,f)=>{assert.equal(k,'pagehide');assert(listeners.delete(f))}
 const reached=Promise.withResolvers(),gate=Promise.withResolvers()
 globalThis.fetch=async(u,o)=>{
  assert(u.href.startsWith(prefix))
  const hold=phase==='slow'
  const r=await network(u,o)
  if(!hold)return r
  const b=await r.arrayBuffer()
  return {status:r.status,headers:r.headers,arrayBuffer:async()=>{
   reached.resolve();await gate.promise;aborted=o.signal.aborted;return b
  }}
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
 async function go(p,a,b,served=b,pin=pins[a+'-'+b]){
  await set(p,a,served)
  const result=await m.visit(a,pin)
  if(result==='committed'){
   assert.equal(h1.textContent,'Course '+a);assert.equal(document.title,h1.textContent)
   assert(lessons.every((l,i)=>l.textContent==='Lesson '+(i+1)+' in course '+a))
   assert.equal(location.href,prefix+'course/'+a+'/')
   assert.equal(current,expected(a,b)[0])
  }
  return result
 }
 assert(await tap('cold',1,1,1))
 const old=go('slow',2,1)
 await Promise.race([reached.promise,sleep(6000,null,{ref:false}).then(()=>{throw Error('hold timeout')})])
 assert.equal(await go('intervening',1,2),'committed')
 assert.equal(await go('return',2,1),'committed')
 assert(await tap('first',2,1,1))
 await set('release');gate.resolve();const late=await old
 assert(aborted)
 const repeat=await tap('repeat',2,1,2)
 const stale=await go('stale',2,2,1)
 const recovery=await go('retry',2,2)
 assert(await tap('recovered',2,2,1))
 const rollback=await go('rollback',2,1)
 assert(await tap('restored',2,1,1))
 const changed=await go('otherCode',2,2,3,sha(read('prior/site/mount/upgrade/course/2/index.html')))
 assert(await tap('repeatAfterCode',2,1,2))
 const total=m.playCount(),opens=events.filter(e=>e.head.startsWith('Course')).length
 const oldAuthority=await go("stalePin",2,2,1,pins["2-1"])
 assert.equal(oldAuthority,"committed");assert.equal(dataset.revision,"1")
 const oldAccepted=!(await tap("stalePinTap",2,2,1));assert(oldAccepted)
 await set('exit');m.unmount();assert.equal(listeners.size,0)
 await sleep(60);host.postMessage('done');const [requests]=await once(host,'message')
 parentPort.postMessage({...workerData,idleMs,events,visits,taps,oldAccepted,oldAuthority,late,repeat,stale,recovery,rollback,changed,total,opens,requests,aborted})
}
