import {client} from './candidate/api.mjs'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {setTimeout as sleep} from 'node:timers/promises'
const unit=262144, c=client({capacity:4*unit,maxActive:4}), pending=new Map()
const make=(label,n)=>Buffer.from('"'+label.repeat(n-3)+'"\n')
const server=createServer((req,res)=>{
 const name=req.url.slice(1), b=make(name[0],name==='E'?unit*2:unit)
 res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip','X-ForX-JSON-Bytes':String(b.length),'X-ForX-JSON-SHA256':createHash('sha256').update(b).digest('hex')})
 res.write(gzipSync(b))
 if(['C','E','Q'].includes(name))res.end()
 else pending.set(name,res)
})
server.listen(0,'127.0.0.1');await once(server,'listening')
const until=async f=>{for(let n=0;n<1500;n++){if(f())return;await sleep(2)}throw Error('barrier timed out')}
const run=(name,signal)=>c.call('http://127.0.0.1:'+server.address().port+'/'+name,{signal,maxBytes:name==='E'?unit*2:unit,timeout:10000})
const original=crypto.subtle.digest,started=Promise.withResolvers(),release=Promise.withResolvers()
let before,after
crypto.subtle.digest=async function(alg,view){
 const promise=original.call(this,alg,view)
 if(view[1]===67){
  before=view[1];started.resolve();await release.promise;after=view[1]
 }
 return promise
}
try{
 const a=run('A');await until(()=>pending.has('A'))
 const b=run('B');await until(()=>pending.has('B'))
 const moving=run('C');await started.promise
 const d=run('D');await until(()=>pending.has('D'))
 pending.get('B').end();pending.get('D').end()
 assert.equal(await b,'B'.repeat(unit-3));assert.equal(await d,'D'.repeat(unit-3))
 assert.equal(await run('E'),'E'.repeat(unit*2-3))
 assert.equal(c.stats().relocations,1);release.resolve()
 assert.equal(await moving,'C'.repeat(unit-3));assert.equal(before,67);assert.equal(after,0)
 pending.get('A').end();assert.equal(await a,'A'.repeat(unit-3))
 assert.ok(c.stats().clean)
 for(let i=0;i<24;i++){
  const ctrl=new AbortController()
  const p=run('X'+i,ctrl.signal)
  const rejected=assert.rejects(p,{name:'AbortError'})
  await until(()=>c.stats().written===unit)
  ctrl.abort();await rejected
  assert.ok(c.stats().clean);assert.equal(c.stats().used,0)
  assert.equal(await run('Q'),'Q'.repeat(unit-3))
 }
 console.log(JSON.stringify({aborts:24,reuse:24,byteAtOriginalPosition:[before,after],...c.stats()}))
}finally{release.resolve();crypto.subtle.digest=original;server.close();server.closeAllConnections()}
