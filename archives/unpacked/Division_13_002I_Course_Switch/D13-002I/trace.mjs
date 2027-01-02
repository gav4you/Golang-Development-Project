import {once} from 'node:events'
import {register} from 'node:module'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const native=read('base/seed/native.txt','utf8').trimEnd().split('\n')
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
 const [file,delay='30000']=process.argv.slice(2)
 const runs=[]
 for(const base of ['/','/repo/'])for(const mode of ['same','query','rebind','mount'])for(const scenario of ['reuse','replace','late']){
  const w=new Worker(new URL(import.meta.url),{workerData:{base,mode,scenario,delay:+delay}})
  runs.push(once(w,'message').then(([row])=>row))
 }
 const rows=await Promise.all(runs)
 writeFileSync(file,JSON.stringify({versions:process.versions,rows},null,2)+'\n')
 for(const r of rows)console.log(r.base,r.mode,r.scenario,r.pages.map(p=>p.results.join('')).join('/'),r.listeners,r.staleWrites,r.requests.length)
}else{
 register('./hooks.mjs',import.meta.url)
 const {base,mode,scenario,delay}=workerData
 const root=mode==='mount'||mode==='rebind'?'site/'+mode:'base'
 const pages=[],listeners=new Set(),namespaces=new Set(),events=[]
 let phase='open',n=0,c,v,dataset,play,stop,out,current='',oldDispose,mod,staleWrites=0
 const gate=Promise.withResolvers(),reached=Promise.withResolvers()
 const host=new Worker(new URL('./serve.mjs',import.meta.url),{workerData:{base,root}})
 const [prefix]=await once(host,'message')
 const sync=async()=>{host.postMessage({n,c,v,dataset,phase});await once(host,'message')}
 const network=fetch
 globalThis.fetch=async(u,o)=>{
  assert(u.href.startsWith(prefix+'cues-'))
  const hold=scenario==='late'&&n===1
  const r=await network(u,o)
  if(hold){
   const data=await r.arrayBuffer()
   reached.resolve()
   await gate.promise
   return {status:r.status,arrayBuffer:async()=>data}
  }
  return r
 }
 globalThis.addEventListener=(k,f)=>{assert.equal(k,'pagehide');listeners.add(f)}
 globalThis.removeEventListener=(k,f)=>{assert.equal(k,'pagehide');assert(listeners.delete(f))}
 globalThis.document={querySelector:q=>({'meta[data-course]':{dataset},'button':play,'#cancel':stop,'output':out})[q]}
 function controls(){
  play={disabled:true};stop={disabled:true};current=''
  out={set textContent(s){
   current=s
   events.push({n,phase,hash:sha(s),head:s.split(' [')[0],match:expected(c,v).indexOf(s)})
   if(phase==='release')staleWrites++
  }}
 }
 let pending,idleMs
 for(const [course,revision] of [[1,1],[2,1],[1,2],[1,1]]){
  n++;phase='open';c=course;v=revision
  const url=prefix+'course/'+c+'/'
  await sync()
  const html=await (await network(url)).text()
  globalThis.WebAssembly=undefined // after the Node-only HTTP client initializes, before any app code
  const jsURL=new URL(html.match(/src="([^"]+)"/)[1],url).href+(mode==='query'?'?visit='+n:'')
  dataset=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1)))
  assert.equal(+dataset.course,c);assert.equal(+dataset.revision,v)
  if(n===1||scenario==='replace')controls()
  globalThis.location=new URL(url)
  await sync()
  const proc=globalThis.process
  globalThis.process=undefined
  try{mod=await import(jsURL)}finally{globalThis.process=proc}
  namespaces.add(mod)
  if(n>1&&mod.mount){
   const dispose=mod.mount()
   oldDispose?.()
   oldDispose=dispose
  }
  const want=expected(c,v)
  const p={n,c,v,listeners:listeners.size,namespaces:namespaces.size,results:[+(current===want[0]&&!play.disabled)],ms:[],observed:[sha(current)]}
  pages.push(p)
  if(n===1){
   phase='idle';await sync();const start=performance.now();await sleep(delay+10);idleMs=performance.now()-start
   if(scenario==='late'){
    phase='held';await sync();pending=play.onclick()
    await Promise.race([reached.promise,sleep(5000,null,{ref:false}).then(()=>{throw Error('hold timeout')})])
    continue
   }
  }
  for(const i of [1,2]){
   phase=i===1?'play':'repeat'
   await sync()
   if(play.disabled||!play.onclick){p.results.push(0);p.ms.push(null)}
   else{
    const t=performance.now();await play.onclick();p.ms.push(performance.now()-t)
    p.results.push(+(current===want[i]&&!play.disabled&&stop.disabled))
   }
   p.observed.push(sha(current))
   if(i===1&&scenario==='late'&&n===2){
    phase='release';await sync();gate.resolve();await pending
    p.afterRelease=+(current===want[i]&&!play.disabled&&stop.disabled)
   }
  }
 }
 phase='exit';await sync()
 let staleCallback=null
 if(mod.unmount){
  const saved=play.onclick,prev=events.length
  mod.unmount();mod.unmount();await saved()
  staleCallback=events.length-prev
  assert(play.disabled&&!play.onclick&&stop.disabled&&!stop.onclick)
 }
 phase='tail';await sync();await sleep(80)
 host.postMessage('done');const [requests]=await once(host,'message')
 parentPort.postMessage({...workerData,idleMs,requests,events,pages,listeners:listeners.size,namespaces:namespaces.size,staleWrites,staleCallback})
}
