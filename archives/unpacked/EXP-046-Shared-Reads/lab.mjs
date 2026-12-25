import {isolated} from './isolate.mjs'
import {share} from './share.mjs'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const pkg=JSON.parse(read('vendor/package.json'))
assert.equal(pkg.version,'11.5.1')
const a=read('cue.bin'),b=read('cue2.bin')
const spec={course:1,revision:1,hash:sha(a)}
function text(buf){return Array.from({length:100},(_,i)=>' ['+String(i*10).padStart(3,'0')+':'+buf.subarray(8+32*i,40+32*i).toString('hex')+']').join('')}
const good=text(a)
assert.notEqual(good,text(b))
async function until(fn,ms=2000){
 const start=performance.now()
 while(!fn()){if(performance.now()-start>ms)return false;await wait(2)}
 return true
}
async function run(klass,mode,scenario,source,rep){
 const app=isolated(),events=[],hold=[],out={},start=performance.now()
 const mark=(op,label)=>events.push([+(performance.now()-start).toFixed(2),op,label])
 let released=false,hits=0
 const server=createServer((req,res)=>{
  assert.equal(req.url,'/cue');assert.equal(req.method,'GET')
  const id=++hits
  mark('GET',id);res.on('close',()=>mark(res.writableFinished?'ended':'disconnected',id))
  const bytes=Buffer.from(a)
  if(scenario==='damage'&&id===1)bytes[99]^=1
  res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store','Connection':'close'})
  if(released)res.end(bytes)
  else {res.write(bytes);hold.push(()=>{if(!res.destroyed)res.end()})}
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/cue'
 const shared=share(app.cues)
 const cache=new klass({max:2,fetchMethod:(k,v,{signal,context})=>app.cues(url,{...context,signal})})
 async function get(d,signal){
  signal.throwIfAborted()
  if(mode==='single')return app.cues(url,{...d,signal})
  if(mode==='owners')return shared.cues(url,{...d,signal})
  const key=JSON.stringify([url,d.course,d.revision,d.hash])
  if(mode==='direct')return cache.fetch(key,{signal,context:d})
  const p=cache.fetch(key,{context:d})
  let abort
  const canceled=new Promise((_,reject)=>{abort=()=>reject(signal.reason);signal.addEventListener('abort',abort,{once:true})})
  try{return await Promise.race([p,canceled])}finally{signal.removeEventListener('abort',abort)}
 }
 async function call(k,s,d=spec){
  mark('join',k)
  try{const v=await get(d,s);out[k]=v===good?'ok':'wrong'}
  catch(e){out[k]=e.name==='Error'?e.message:e.name}
  mark('settle',k+' '+out[k])
 }
 const x=new AbortController(),y=new AbortController(),z=new AbortController()
 try{
  const jobs=[call('A',x.signal)]
  assert(await until(()=>app.stats().cue.written===3208),'body barrier')
  const bad=scenario==='revision'?{...spec,revision:2,hash:sha(b)}:spec
  const follower=scenario==='deadline'?AbortSignal.timeout(40):y.signal
  jobs.push(call('B',follower,bad))
  if(['leader','both','retry'].includes(scenario)){mark('cancel','A');x.abort()}
  if(['follower','both','retry'].includes(scenario)){mark('cancel','B');y.abort()}
  if(scenario==='retry')jobs.push(call('C',z.signal))
  if(scenario==='deadline'){await once(follower,'abort');mark('deadline','B')}
  if(scenario==='both')await until(()=>events.some(e=>e[1]==='disconnected'),180)
  await wait(8)
  const before={out:{...out},stats:app.stats().cue,closed:events.some(e=>e[1]==='disconnected')}
  mark('release',null);released=true;hold.forEach(f=>f())
  await Promise.all(jobs)
  assert(await until(()=>app.stats().cue.clean&&!app.stats().cue.queued),'drain')
  if(scenario==='damage')await call('C',z.signal)
  if(scenario==='both')await wait(5)
  assert(app.stats().cue.clean&&!app.stats().cue.queued)
  assert.deepEqual(shared.stats(),{groups:0,pending:0,waiters:0})
  const wanted={normal:['ok','ok'],leader:['AbortError','ok'],follower:['ok','AbortError'],both:['AbortError','AbortError'],retry:['AbortError','AbortError','ok'],deadline:['ok','TimeoutError'],revision:['ok','digest'],damage:['digest',mode==='single'?'ok':'digest','ok']}[scenario]
  const match=['A','B','C'].every((k,i)=>out[k]===wanted[i])
  if(mode==='owners'){
   assert(match,JSON.stringify({scenario,out,events}))
   assert.equal(hits,['retry','revision','damage'].includes(scenario)?2:1)
   if(scenario==='both')assert(before.closed)
  }
  console.log(JSON.stringify({source,rep,mode,scenario,out,match,hits,before,events}))
 }finally{server.close();server.closeAllConnections()}
}
const sources=['.','./raw']
const modes=['single','direct','race','owners']
const scenarios=['normal','leader','follower','both','retry','deadline','revision','damage']
console.log(JSON.stringify({node:process.version,versions:process.versions,package:pkg.version,sha:[sha(a),sha(b)],sources,modes,scenarios}))
for(const source of sources){
 const {LRUCache}=await import('./vendor/'+pkg.exports[source].import.browser.default)
 for(let rep=0;rep<Number(process.argv[2]??3);rep++)for(const mode of modes)for(const scenario of scenarios)await run(LRUCache,mode,scenario,source,rep)
}
