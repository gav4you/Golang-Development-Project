import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {client} from './api.mjs'
const N=262144, body=i=>JSON.stringify(String(i).repeat(N-2))
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','application/json')
 if(req.url==='/hold'){res.flushHeaders();return}
 if(req.url.startsWith('/case/')){
  const [, ,n,extra]=req.url.split('/').map(Number)
  res.write('7'+' '.repeat(n-1))
  if(extra===2)return
  res.end(extra?' ':'');return
 }
 if(req.url==='/over'){res.write(body(1));res.end(' ');return}
 res.end(body(+req.url.slice(1)))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
async function test(mode,stop){
 const ctl=new AbortController()
 const r=await fetch(base+'/hold',{signal:ctl.signal})
 const shared=mode==='shared'?new Uint8Array(4*N):null
 const slots=Array.from({length:4},(_,i)=>mode==='shared'?shared.subarray(i*N,(i+1)*N):new Uint8Array(N))
 for(let i=1;i<=3;i++)slots[i].fill(i)
 const reader=r.body.getReader({mode:'byob'})
 const p=reader.read(slots[0]).then(x=>({done:x.done,returned:x.value?.buffer.byteLength??0}),e=>({error:e.name}))
 const lengths=slots.map(v=>v.byteLength)
 const writes=slots.slice(1).map((v,i)=>{try{v.set([10+i]);return v[0]===10+i&&v[N-1]===1+i}catch(e){return e.name}})
 if(stop==='cancel')await reader.cancel()
 else ctl.abort()
 const result=await p
 reader.releaseLock()
 assert.equal(writes.filter(x=>x===true).length,mode==='shared'?0:3)
 assert.deepEqual(result,stop==='cancel'?{done:true,returned:0}:{error:'AbortError'})
 return {mode,stop,lengths,writes,result}
}
// For trusted Fetch bodies only. If full, reuse the last byte to check for excess.
// Any extra byte invalidates the entire response. Never parse a cancelled read.
async function isolated(path,probe,cap=N){
 const r=await fetch(base+path),reader=r.body.getReader({mode:'byob'})
 let a=new Uint8Array(cap),used=0
 try{
  for(;;){
   const full=used===cap
   if(full&&!probe){await reader.cancel();break}
   const read=reader.read(a.subarray(full?cap-1:used))
   if(full&&path.startsWith('/case/')&&path.endsWith('/2'))await reader.cancel()
   const {value,done}=await read
   if(!value)throw Error('discarded')
   a=new Uint8Array(value.buffer)
   if(full&&value.length){await reader.cancel();return 'oversize'}
   used+=value.length
   if(done)break
  }
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(a.subarray(0,used)))
  if(path.startsWith("/case/"))assert.equal(data,7)
  else assert.equal(data,String(path==='/over'?1:path.slice(1)).repeat(N-2))
  return 'accepted'
 }finally{reader.releaseLock()}
}
try{
 const out={node:process.version,undici:process.versions.undici,N}
 const c=client({capacity:4*N}), ac=new AbortController()
 const call=(p,signal)=>c.call(base+p,{signal,maxBytes:N,timeout:5000})
 const pending=call('/hold',ac.signal).catch(e=>e.name)
 const values=await Promise.all([1,2,3].map(i=>call('/'+i)))
 values.forEach((v,i)=>assert.equal(v,String(i+1).repeat(N-2)))
 out.peak=c.stats().peak
 assert.equal(out.peak,4*N)
 ac.abort()
 out.baseline=[values.length,await pending,await call('/over').then(()=> 'accepted',e=>e.name),c.stats().clean]
 assert.deepEqual(out.baseline,[3,'AbortError','RangeError',true])
 out.siblings=[]
 for(const mode of ['shared','isolated'])for(const stop of ['cancel','abort'])out.siblings.push(await test(mode,stop))
 out.noProbe=await isolated('/over',false)
 out.probe=await Promise.all(['/1','/2','/3','/over'].map(p=>isolated(p,true)))
 assert.equal(out.noProbe,'accepted')
 assert.deepEqual(out.probe,['accepted','accepted','accepted','oversize'])
 out.boundaries=[]
 for(const cap of [1,2,63,64,65,65535,65536,65537,N]){
  const results=[]
  for(const extra of [0,1,2])results.push(await isolated('/case/'+cap+'/'+extra,true,cap).catch(e=>e.message))
  assert.deepEqual(results,['accepted','oversize','discarded'])
  out.boundaries.push({cap,results})
 }
 console.log(JSON.stringify(out,null,2))
}finally{server.close();server.closeAllConnections()}
