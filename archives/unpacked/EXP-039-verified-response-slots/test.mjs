import {client} from './verified.mjs'
import {isolated} from './isolate.mjs'
import {lab} from './controls.mjs'
import {readFileSync as read} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const sha=b=>createHash('sha256').update(b).digest('hex')
const cue=read('cue.bin'),unit=262144
assert.equal(sha(cue),'cd34883bdea6dba12d51549edf742882fbe478dbd679883e8db6897c75f47eae')
const native=read('native.txt','utf8').split('\n')[1]
const json=n=>Buffer.from('"'+('x'.repeat(n-3))+'"\n')
const doc=json(unit),plans=new Map()
const src=process.binding('natives')['internal/deps/undici/undici']
const section=src.slice(src.indexOf('if (request.integrity) {'),src.indexOf('if (request.integrity) {')+1300)
assert(section.includes('fullyReadBody(response.body, processBody, processBodyError)'))
const output={node:process.version,undici:process.versions.undici,zlib:process.versions.zlib,sourceHash:sha(src),matrices:[],waves:[],admission:[]}
const server=createServer((req,res)=>{
 const plan=plans.get(req.url)
 assert(plan&&req.method==='GET'&&!plan.called)
 plan.called=true
 const {spec,wire,hold}=plan
 res.writeHead(spec.status,{'Content-Type':spec.mime,'Cache-Control':'no-store','Connection':'close',
  ...(spec.gzip?{'Content-Encoding':'gzip'}:{}),...(hold?{}:{'Content-Length':wire.length})})
 if(!hold){res.end(wire);return}
 res.on('close',()=>{plan.closed=true})
 res.write(wire,()=>plan.sent.resolve())
 plan.end=()=>{if(!res.destroyed)res.end()}
 if(plan.release)plan.end()
})
server.listen(0,'127.0.0.1');await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const modes=['sri','prefix','bounded']
function build(mode,capacity=unit*4){
 const options={capacity,maxActive:4,maxQueue:4}
 return mode==='bounded'?client(options):lab(mode,options)
}
function plan(body,type,gzip,condition='valid',hold=false){
 const url='/'+plans.size
 let payload=body
 if(condition==='extra')payload=Buffer.concat([body,Buffer.from(' ')])
 if(condition==='short')payload=body.subarray(0,body.length-1)
 if(condition==='changed'){payload=Buffer.from(body);payload[18]^=1}
 const mime=condition==='type'?'text/plain':type==='cue'?'application/octet-stream':'application/json'
 const wire=gzip?gzipSync(payload):payload
 const spec={url,gzip,mime,status:condition==='status'?503:200,condition,expectedBytes:body.length,decoded:payload.length,encoded:wire.length,expectedHash:sha(body),actualHash:sha(payload),wireHash:sha(wire)}
 const p={spec,wire,hold,sent:Promise.withResolvers(),input:{bytes:body.length,hash:sha(body),type,course:condition==='binding'?2:1,revision:1}}
 plans.set(url,p);return p
}
async function call(c,p,opt={}){
 let value
 try{value=await c.read(base+p.spec.url,{...p.input,...opt})}
 catch(e){return ['TimeoutError','AbortError','TypeError'].includes(e.name)?e.name:e.message}
 if(p.input.type==='cue')assert.equal('Ready base|shared|setM|setP|setZ|play|Z'+value,native)
 else assert.equal(value,'x'.repeat(p.input.bytes-3))
 return 'ok'
}
async function wave(mode,gzip,condition,finish){
 const c=build(mode),ticket=new AbortController()
 const slow=Array.from({length:4},()=>plan(doc,'json',gzip,condition,true))
 const small=plan(cue,'cue',gzip)
 const launched=slow.map(p=>call(c,p,{signal:ticket.signal,timeout:5000}))
 // The selected course queues behind the four full reservations before any response.
 const fast=call(c,small,{timeout:5000})
 const start=c.stats()
 assert.equal(start.used,4*unit);assert.equal(start.queued,1)
 await Promise.all(slow.map(p=>p.sent.promise))
 await sleep(500)
 const before=c.stats(),early=!!small.called,closed=slow.filter(p=>p.closed).length
 if(finish==='abort')ticket.abort()
 else slow.forEach(p=>p.end())
 const results=await Promise.all(launched),fifth=await fast
 slow.forEach(p=>p.end())
 const end=c.stats()
 output.waves.push({mode,gzip,condition,finish,requests:[...slow,small].map(p=>p.spec),start,before,early,closed,results,fifth,end})
 assert.equal(fifth,'ok');assert(end.clean&&end.used===0&&end.queued===0)
}
async function admission(policy,gzip){
 const split=policy==='isolated'||policy==='occupied'
 const a=split?isolated():client({capacity:4*unit,maxActive:policy==='limit3'?3:4,maxQueue:4,bypass:1})
 const c=split?{read:(url,p)=>p.type==='cue'?a.cues(url,p):a.json(url,p)}:a
 const holds=Array.from({length:4},(_,i)=>policy==='occupied'&&i===3?
  plan(cue,'cue',gzip,'valid',true):plan(doc,'json',gzip,'valid',true))
 const slow=holds.map(p=>call(c,p,{timeout:5000}))
 const small=plan(cue,'cue',gzip)
 const t0=performance.now()
 const fifth=await call(c,small,{timeout:350})
 const elapsed=performance.now()-t0
 const before=a.stats(),dispatched=holds.filter(p=>p.called).length
 for(const p of holds){p.release=true;p.end?.()}
 const results=await Promise.all(slow)
 const recovery=plan(cue,'cue',gzip),after=await call(c,recovery)
 const end=a.stats()
 output.admission.push({policy,gzip,dispatched,before,fifth,requested:!!small.called,after,results,end,elapsed,
  requests:[...holds,small,recovery].map(p=>({...p.spec,called:!!p.called}))})
 assert(results.every(r=>r==='ok')&&after==='ok')
 assert.equal(fifth,policy==='isolated'?'ok':'TimeoutError')
 assert.equal(!!small.called,policy==='isolated')
 assert(split?(end.json.clean&&end.cue.clean):end.clean)
}
try{
 for(const mode of modes)for(const gzip of [false,true]){
  const c=build(mode)
  for(const [type,b] of [['cue',cue],['json',doc]])for(const fault of ['valid','short','extra','changed','type','status',...(type==='cue'?['binding']:[])]){
   const p=plan(b,type,gzip,fault)
   const outcome=await call(c,p)
   output.matrices.push({mode,type,...p.spec,outcome})
   assert.equal(outcome==='ok',fault==='valid'||(fault==='extra'&&mode==='prefix'))
   assert(c.stats().clean)
  }
 }
 for(const mode of modes)for(const gzip of [false,true])for(const [condition,finish] of [['extra','eof'],['valid','eof'],['valid','abort']]){
  await wave(mode,gzip,condition,finish)
 }
 for(const policy of ['pooled','limit3','isolated','occupied'])for(const gzip of [false,true])await admission(policy,gzip)
 output.requests=[...plans.values()].filter(p=>p.called).length
 assert.equal(output.requests,210)
 console.log(JSON.stringify(output,null,2))
}finally{server.closeAllConnections();server.close()}
