import {createServer} from 'node:http'
import {once} from 'node:events'
import {workerData,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {readFileSync as read} from "node:fs"
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')

const {base,root}=workerData
const requests=[]
let n,c,v,dataset,phase
 const server=createServer((req,res)=>{
  assert(req.url.startsWith(base)&&req.method==='GET')
  let key=req.url.slice(base.length).split('?')[0]
  const nav=key.startsWith('course/'),script=/^course-[0-9a-f]{64}\.js$/.test(key)
  assert(nav||script||/^cues-[0-9a-f]{64}\.bin$/.test(key))
  const b=read((v===3?'prior/site/mount':root)+'/'+(v===1?'preview':'upgrade')+'/'+key+(nav?'index.html':''))
  if(!nav)assert(key.includes(sha(b)))
  const body=gzipSync(b,{level:9})
  requests.push({phase,n,c,v,path:req.url,reason:nav?'titles and route':script?'startup and controls':'selected Play cues',bytes:b.length,gzip:body.length,sha:sha(b),status:200,selected:nav||script||dataset.cues===sha(b)})
  res.writeHead(200,{'Content-Type':nav?'text/html':script?'text/javascript':'application/octet-stream','Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':script?'public, max-age=31536000, immutable':'no-store','Connection':'close'})
  res.end(body)
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const prefix='http://127.0.0.1:'+server.address().port+base

parentPort.postMessage(prefix)
parentPort.on('message',data=>{
 if(data==='done'){server.close();parentPort.postMessage(requests);parentPort.close();return}
 ;({n,c,v,dataset,phase}=data)
 parentPort.postMessage(true)
})
