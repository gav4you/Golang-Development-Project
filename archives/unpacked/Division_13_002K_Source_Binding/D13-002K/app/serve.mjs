import {createServer} from 'node:http'
import {once} from 'node:events'
import {workerData,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const {base,root,size,mode}=workerData, requests=[]
let phase,head,rev,dataset
const server=createServer((req,res)=>{
 assert(req.url.startsWith(base)&&req.method==='GET')
 const key=req.url.slice(base.length)
 const nav=key==='course/1/',script=/^course-[0-9a-f]{64}\.js$/.test(key)
 const index=key===(mode==='catalog'?'all.txt':'heads/1.txt')
 assert(nav||script||index||/^cues-[a-f0-9]{64}\.bin$/.test(key))
 let b=read(root+'/'+(nav?'page'+rev:index?(mode==='catalog'&&size>1?size:head):key))
 if(index&&phase==='malformed')b=Buffer.concat([b,Buffer.alloc(128)])
 if(script||!index&&!nav)assert(key.includes(sha(b)))
 const body=gzipSync(b,{level:9})
 requests.push({phase,head,rev,path:req.url,reason:nav?'course titles':script?'registry and controls':index?(mode==='catalog'?'all course records':'selected record'):'selected cues',bytes:b.length,gzip:body.length,sha:sha(b),status:200,selected:index?mode!=='catalog'||size===1:nav||script||dataset.cues===sha(b)})
 res.writeHead(200,{'Content-Type':nav?'text/html':script?'text/javascript':index?'text/plain':'application/octet-stream','Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':script?'public, max-age=31536000, immutable':'no-store','Connection':'close'})
 res.end(body)
})
server.listen(0,'127.0.0.1');await once(server,'listening')
parentPort.postMessage('http://127.0.0.1:'+server.address().port+base)
parentPort.on('message',data=>{
 if(data==='done'){server.close();parentPort.postMessage(requests);parentPort.close();return}
 ;({phase,head,rev,dataset}=data)
 parentPort.postMessage(true)
})
