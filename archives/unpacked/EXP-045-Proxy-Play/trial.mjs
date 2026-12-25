import {Agent,createServer,get} from 'node:http'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {isolated} from './isolate.mjs'
import {latest} from './latest.mjs'
const host='127.0.0.1',sha=b=>createHash('sha256').update(b).digest('hex')
const first=readFileSync('cue.bin'), second=readFileSync('cue2.bin')
const bulk=Buffer.from('"'+ 'x'.repeat(262141)+'"\n')
const cue=(revision,timeout=350)=>({course:1,revision,timeout,hash:sha(revision===1?first:second)})
const decode=b=>Array.from({length:100},(_,i)=>' ['+String(i*10).padStart(3,'0')+':'+b.subarray(8+i*32,40+i*32).toString('hex')+']').join('')
assert(readFileSync('native.txt','utf8').split('\n')[1].endsWith(decode(first)))
assert.notEqual(decode(first),decode(second))
const cases=[
 // name, separate slots, propagate downstream cancel, incumbent, queue strategy
 ['shared',false,false],['socket80',false,false,null,'socket'],
 ['sharedCancel',false,true],['split',true,false],
 ['oldIgnored',true,false,'replace'],['oldCanceled',true,true,'replace'],
 ['otherLive',true,true,'live'],['queue80',true,true,'live','queue'],
 ['agentBurst',true,true,'burst'],['gateBurst',true,true,'burst','gate'],
 ['gateRecovery',true,true,'burst','gate'],['gateExpiry',true,true,'live','gate']
]
async function listen(fn){
 const s=createServer(fn);s.listen(0,host);await once(s,'listening');return s
}
async function until(check,msg){
 const stop=performance.now()+2400
 while(!check()){if(performance.now()>stop)throw Error('barrier '+msg);await sleep(2)}
}
async function run([name,split,cancel,prior,policy],rep){
 const events=[],start=performance.now(),mark=(what,path,extra)=>events.push([+(performance.now()-start).toFixed(3),what,path,extra])
 const count=(what,p)=>events.filter(x=>x[1]===what&&(!p||x[2]===p)).length
 const wait=(e,p)=>until(()=>count(e,p),e+p)
 const agent=n=>new Agent({keepAlive:false,maxSockets:n})
 const jsonAgent=agent(split?1:2),cueAgent=split?agent(1):jsonAgent
 const size=a=>Object.values(a.requests).reduce((n,v)=>n+v.length,0)
 const held=[],queue=new Set()
 let open=false,busy=false
 const origin=await listen((req,res)=>{
  const p=req.url,b=p.startsWith('/b')
  mark('origin',p)
  res.on('close',()=>mark('originClose',p,res.writableFinished))
  res.writeHead(200,{'Content-Type':b?'application/json':'application/octet-stream','Connection':'close'})
  const bytes=b?bulk:p==='/old'?first:second
  if(!open&&(b||p==='/old')){
   res.write(bytes)
   held.push(()=>{if(!res.destroyed)res.end()})
  }else res.end(bytes)
 })
 const proxy=await listen((req,res)=>{
  const p=req.url,b=p.startsWith('/b'),gated=policy==='gate'&&!b
  if(req.method!=='GET'||!/^\/(b1|b2|old|new|q\d+)$/.test(p)){res.writeHead(404);res.end();return}
  mark('proxy',p)
  let upstream,timer
  res.once('close',()=>{
   if(res.writableFinished)return
   mark('disconnect',p)
   if(cancel){
    clearTimeout(timer);queue.delete(send);upstream?.destroy()
    mark('cancel',p,size(cueAgent))
   }
  })
  function send(){
   clearTimeout(timer)
   if(gated)busy=true
   mark('submit',p)
   upstream=get({host,port:origin.address().port,path:p,agent:b?jsonAgent:cueAgent},r=>{
    r.on('error',()=>res.destroy())
    if(res.destroyed){r.resume();return}
    res.writeHead(200,{'Content-Type':r.headers['content-type'],'Connection':'close'})
    r.pipe(res)
   })
   upstream.on('error',e=>{mark('error',p,e.code);if(!res.writableEnded)res.destroy()})
   upstream.once('socket',()=>mark('socket',p))
   upstream.once('close',()=>{
    mark('upstreamClose',p)
    if(gated){busy=false;const next=queue.values().next().value;if(next){queue.delete(next);next()}}
   })
   if(p==='/new'&&policy==='socket')upstream.setTimeout(80,()=>{mark('socketTimeout',p);upstream.destroy()})
  }
  if(gated&&busy){
   if(queue.size>=1){mark('reject',p,503);res.writeHead(503);res.end('full');return}
   queue.add(send)
  }else send()
  if((policy==='queue'&&p==='/new')||queue.has(send)){
   timer=setTimeout(()=>{
    queue.delete(send);mark('expire',p);res.writeHead(503);res.end('busy');upstream?.destroy()
   },policy==='gate'&&name!=='gateExpiry'?1200:80)
   upstream?.once('socket',()=>clearTimeout(timer))
  }
 })
 const url='http://'+host+':'+proxy.address().port
 const app=isolated(),other=isolated(),paint=[]
 const preview=latest(app.cues,v=>{assert.equal(v,decode(second));paint.push(2)})
 const result=async promise=>{try{return await promise}catch(e){return e.name+':'+e.message}}
 try{
  const docs=['/b1','/b2'].map(p=>result(app.json(url+p,{bytes:bulk.length,hash:sha(bulk),timeout:6000}).then(x=>{assert.equal(x.length,262141);return 'ok'})))
  await until(()=>count('proxy')===2&&count('origin')===(split?1:2),'bulk')
  let old
  if(prior){
   old=prior==='replace'?result(preview.show(url+'/old',cue(1,6000))):result(other.cues(url+'/old',cue(1,6000)).then(v=>{assert.equal(v,decode(first));return 'liveOK'}))
   await wait('origin','/old')
   await until(()=>(prior==='replace'?app:other).stats().cue.written===3208,'old body')
  }
  if(prior==='burst')for(let i=0;i<12;i++){
   const p='/q'+i,ac=new AbortController()
   const job=result(app.cues(url+p,{...cue(2,2000),signal:ac.signal}))
   await wait('proxy',p);ac.abort();assert.match(await job,/^AbortError/)
   await wait('disconnect',p)
  }
  const t=performance.now()
  mark('tap','/new')
  const active=result(preview.show(url+'/new',cue(2)))
  if(name==='gateRecovery'){
   await wait('proxy','/new')
   assert.equal(queue.size,1)
   const blocked=await result(isolated().cues(url+'/q99',cue(2)))
   mark('overflow','/q99',blocked);assert.equal(blocked,'Error:status')
   mark('releaseOld','/old');held.at(-1)()
  }
  const status=await active
  const ms=+(performance.now()-t).toFixed(2)
  mark('settled','/new',status)
  if(status.startsWith('TimeoutError'))await wait('disconnect','/new')
  if(prior==='replace')await wait('disconnect','/old')
  const before={pendingCueAgent:size(cueAgent),gate:queue.size,bulkStarts:count('origin','/b1')+count('origin','/b2'),newStarts:count('origin','/new'),oldClosed:count('originClose','/old'),client:app.stats()}
  mark('release','all');open=true;held.forEach(f=>f())
  const previous=await old
  assert.deepEqual(await Promise.all(docs),['ok','ok'])
  await until(()=>count('upstreamClose')===count('submit')&&!size(cueAgent)&&!size(jsonAgent)&&!queue.size&&!busy,'drain')
  for(const a of [app,other])for(const pool of Object.values(a.stats()))assert(pool.clean&&!pool.active&&!pool.queued)
  const late=count('origin','/new')-before.newStarts
  const stray=events.filter(e=>e[1]==='origin'&&e[2].startsWith('/q')).length
  const row={name,rep,status,ms,previous,paint,before,late,stray,events}
  console.log(JSON.stringify(row))
  console.error(rep,name,status.split(':')[0],ms,previous,before.pendingCueAgent,late,stray)
 }finally{
  for(const a of [cueAgent,jsonAgent])a.destroy()
  for(const s of [proxy,origin]){s.close();s.closeAllConnections()}
 }
}
console.log(JSON.stringify({node:process.version,v8:process.versions.v8,undici:process.versions.undici,arch:process.arch,os:process.platform,inputs:[bulk,first,second].map(b=>[b.length,sha(b)]),cases}))
for(let r=0;r<Number(process.argv[2]||3);r++)for(const c of cases.slice(r).concat(cases.slice(0,r)))await run(c,r)
