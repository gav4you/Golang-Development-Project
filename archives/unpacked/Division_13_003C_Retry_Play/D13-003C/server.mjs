import {once} from 'node:events'
import {parentPort} from 'node:worker_threads'
import {createServer} from 'node:http'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,brotliCompressSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const sha=b=>createHash('sha256').update(b).digest('hex')

parentPort.on('message',async({id,mode,base,fault,files,names,flags})=>{
 const row={hits:[]};let attempts=0
 const data=Object.fromEntries(Object.keys(files).map(key=>[key,read('sites/'+mode+'/public/'+key)]))
 const server=createServer(async(q,r)=>{
  const url=q.url,nav=url===base+'course/1/'
  assert(url.startsWith(base)&&q.method==='GET')
  const key=nav?'course/1/index.html':url.slice(base.length)
  let b=data[key],status=200
  assert.ok(b)
  const feature=/^(action|cues)-/.test(key)
  if(feature){
   attempts++
   if(fault==='gone'){status=404;b=Buffer.from('retired')}
   if(attempts===1){
    if(fault==='503'){status=503;b=Buffer.from('busy')}
    if(fault==='short')b=b.subarray(0,b.length-10)
    if(fault==='changed'){
     b=Buffer.from(b)
     if(mode!=='packed'){const i=b.indexOf('[000:5fe');assert.ok(i>0);b[i+5]=54}
     else b[0]^=1
    }
   }
  }
  const body=gzipSync(b,{level:9})
  const phase=names[Atomics.load(flags,0)]
  const rec={phase,url,status,why:files[key].why,decoded:b.length,gzip:body.length,sha256:sha(b),written:0}
  row.hits.push(rec)
  r.writeHead(status,{'Content-Type':nav?'text/html':key.endsWith('.js')?'text/javascript':'application/octet-stream','Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':'no-store','Connection':'close'})
  if(feature&&phase==='cancel'){
   r.write(body.subarray(0,256));rec.written=256;parentPort.postMessage({id,seen:true});await sleep(180)
   if(r.destroyed)return
   r.end(body.subarray(256))
  }else r.end(body)
  rec.written=body.length
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 parentPort.postMessage({id,port:server.address().port})
 const done=setInterval(()=>{
  if(Atomics.load(flags,0)===names.length-1){
   clearInterval(done)
   server.close(()=>parentPort.postMessage({id,hits:row.hits}))
  }
 },25)
})
