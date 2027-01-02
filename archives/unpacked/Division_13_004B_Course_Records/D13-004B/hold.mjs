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
 const [dir,file]=process.argv.slice(2),jobs=[]
 for(const base of ['/','/repo/']){
   const w=new Worker(new URL(import.meta.url),{workerData:{base,root:dir,delay:30000}})
   jobs.push(once(w,'message').then(([r])=>r))
 }
 writeFileSync(file,JSON.stringify(await Promise.all(jobs),null,2)+'\n')
}else{
 register('./hooks.mjs',import.meta.url)
 const {base,root,delay}=workerData
 const host=new Worker(new URL('./public.mjs',import.meta.url),{workerData:{base,root}})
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
 const RealDate=Date
 globalThis.Date=class extends RealDate{static now(){return 1797757250000}}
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
 assert(await tap('first',1,1,1))
 for(const [p,c,v] of [['last',10000,1],['mid',5000,1],['last2',10000,2],['back',1,1]]){
  await set(p)
  const t=performance.now(),verdict=await m.visit(c)
  outcomes.push({p,ms:performance.now()-t,verdict})
  assert.equal(verdict,'committed');assert.equal(current,expected(c,v)[0])
  assert.equal(location.href,prefix+'course/'+c+'/');assert.equal(+dataset.revision,v)
  assert(lessons.every((l,i)=>l.textContent==='Lesson '+(i+1)+' in course '+c))
  assert(await tap(p+'Tap',c,v,1));assert(await tap(p+'Repeat',c,v,2))
 }
 await set('tail');m.unmount();await sleep(80)
 assert.equal(listeners.size,0)
 host.postMessage('done');const [requests]=await once(host,'message')
 assert.equal(requests.length,15);assert(requests.every(q=>q.selected))
 assert.equal(requests.filter(q=>q.fromEdit).length,2)
 parentPort.postMessage({base,requests,idleMs,events,taps,visits,outcomes})
}
