import {parentPort,workerData} from 'node:worker_threads'
import {register} from 'node:module'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const {base,dir}=workerData,requests=[]
 const sha=b=>createHash('sha256').update(b).digest('hex')
let phase='open'
const server=createServer((req,res)=>{
 const url=req.url
 assert(url.startsWith(base)&&req.method==='GET')
 const path=url.slice(base.length)
 const nav=path==='course/1/',code=/^course-[0-9a-f]{64}\.js$/.test(path)
 assert(nav||code||/^cues-[0-9a-f]{64}\.bin$/.test(path))
 const b=read(dir+'/public/'+path+(nav?'index.html':''))
 if(!nav)assert(path.includes(sha(b)))
 if(phase==='corrupt')b[99]^=1
 const body=gzipSync(b,{level:9})
 requests.push({phase,url,bytes:b.length,gzip:body.length,sha256:sha(b),reason:nav?'selected course titles':code?'Go startup, registry and controls':'100 selected cue IDs'})
 res.writeHead(200,{'Content-Encoding':'gzip','Content-Length':body.length,'Content-Type':nav?'text/html':code?'text/javascript':'application/octet-stream','Cache-Control':'no-store'})
 res.end(body)
})
server.listen(0,'127.0.0.1');await once(server,'listening')
parentPort.postMessage(server.address().port)
parentPort.on('message',p=>{
 if(p==='done'){server.close();parentPort.postMessage(requests);parentPort.close()}
 else{phase=p;parentPort.postMessage(true)}
})
