import {latest} from './latest.mjs'
import {isolated} from './isolate.mjs'
import {readFileSync as read} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const bytes=[null,read('cue.bin'),read('cue2.bin')]
const sha=b=>createHash('sha256').update(b).digest('hex')
const descriptor=v=>({hash:sha(bytes[v]),course:1,revision:v,timeout:1500})
const expected=v=>Array.from({length:100},(_,i)=>' ['+String(i*10).padStart(3,'0')+':'+sha(String(i)+(v===2&&!i?'edit':''))+']').join('')
const rows=[]
for(const count of [1,3,25])for(const policy of ['fifo','latest','leave']){
 const pool=isolated(),hits=[],paints=[]
 const server=createServer((req,res)=>{
  hits.push(req.url)
  res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store','Connection':'close'})
  if(req.url==='/old')res.write(bytes[1])
  else res.end(bytes[2])
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 try{
  const base='http://127.0.0.1:'+server.address().port
  const ui=latest(pool.cues,s=>{assert.equal(s,expected(2));paints.push(sha(s))})
  const fifo=async(url,d)=>{
   try{const s=await pool.cues(url,{...d,timeout:350});paints.push(sha(s));return 'shown'}
   catch(e){return e.name}
  }
  const show=policy==='fifo'?fifo:ui.show
  const old=show(base+'/old',descriptor(1))
  const since=performance.now()
  while(pool.stats().cue.written!==3208){
   if(performance.now()-since>300)throw Error('original did not reach held state')
   await sleep(1)
  }
  const jobs=[]
  for(let i=1;i<=count;i++){
   const d=descriptor(2);jobs.push(show(base+'/'+i,d));d.revision=1;d.hash='changed after call'
  }
  if(policy==='leave')ui.cancel()
  const [previous,...outcomes]=await Promise.all([old,...jobs])
  const stats=pool.stats()
  assert(stats.cue.clean&&stats.json.clean)
  if(policy==='fifo'){
   assert.equal(previous,'TimeoutError')
   assert.equal(outcomes.filter(x=>x==='QueueFull').length,count-1)
  }else{
   assert.equal(previous,'AbortError')
   assert.equal(paints.length,policy==='leave'?0:1)
   assert.equal(outcomes.at(-1),policy==='leave'?'replaced':'shown')
   assert.deepEqual(hits,policy==='leave'?['/old']:['/old','/'+count])
  }
  rows.push({count,policy,hits,paints,previous,outcomes,stats})
 }finally{server.closeAllConnections();server.close()}
}
console.log(JSON.stringify(rows,null,2))
