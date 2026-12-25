import {createServer} from 'node:http'
import {once} from 'node:events'
import {workerData,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {readFileSync as read,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const {base,root}=workerData,requests=[]
let phase,dataset,edited=false
const server=createServer((req,res)=>{
 assert(req.url.startsWith(base)&&req.method==='GET')
 const key=req.url.slice(base.length)
 const nav=/^course\/[0-9]+\/$/.test(key),script=/^course-[0-9a-f]{64}\.js$/.test(key),head=/^heads\/[0-9]+\.txt$/.test(key)
 assert(nav||script||head||/^cues-[a-f0-9]{64}\.bin$/.test(key))
 const file=key+(nav?'index.html':'')
 const fromEdit=edited&&existsSync(root+'/edit/'+file)
 const b=read(root+(fromEdit?'/edit/':'/10000/public/')+file)
 if(script||!head&&!nav)assert(key.includes(sha(b)))
 const body=gzipSync(b,{level:9})
 requests.push({phase,path:req.url,fromEdit,reason:nav?'course titles':script?'registry and controls':head?'selected record':'selected cues',bytes:b.length,gzip:body.length,sha:sha(b),status:200,selected:head||nav||script||dataset.cues===sha(b)})
 res.writeHead(200,{'Content-Type':nav?'text/html':script?'text/javascript':head?'text/plain':'application/octet-stream','Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':'no-store','Connection':'close'})
 res.end(body)
})
server.listen(0,'127.0.0.1');await once(server,'listening')
parentPort.postMessage('http://127.0.0.1:'+server.address().port+base)
parentPort.on('message',data=>{
 if(data==='done'){server.close();parentPort.postMessage(requests);parentPort.close();return}
 ;({phase,dataset}=data)
 if(phase==='last2')edited=true
 parentPort.postMessage(true)
})
