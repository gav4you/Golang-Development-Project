import vm from 'node:vm'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {setTimeout as wait} from 'node:timers/promises'
const sha=(b,f='hex')=>createHash('sha256').update(b).digest(f)
const idle=Number(process.argv[2]??30000)
const doc=i=>'course/'+i+'/'
const fixture=(mode,p)=>read('preview/'+mode+'/public/'+p)
const nodeMeta={node:process.version,v8:process.versions.v8,undici:process.versions.undici,zlib:process.versions.zlib,idle}
function ref(i){
 const n=read('n/archive/'+(i===1?'order':'override')+'/native.txt','utf8').trimEnd().split('\n')
 if(i===1)return n
 // Only course 1 has native evidence. Derive course 2 by the 004A lesson rule.
 return n.map(s=>s.replace('Course 1 ','Course 2 ').replace(/\[(\d{3}):[a-f0-9]{64}\]/g,(_,k)=>'['+k+':'+sha(String(100+Number(k)/10))+']'))
}
async function session(base,arm,start){
 const mode=arm==='winner'?'exact':arm
 let phase='open',visit=0
 const requests=[],visits=[],cache=new Map()
 const server=createServer((req,res)=>{
  assert(req.url.startsWith(base)&&req.method==='GET')
  const p=req.url.slice(base.length)
  const html=/^course\/[12]\/$/.test(p),js=/^course-[a-f0-9]{64}\.js$/.test(p)
  assert(html||js||/^cues-[a-f0-9]{64}\.bin$/.test(p))
  let b=fixture(mode,p+(html?'index.html':''))
  if(html&&arm==='winner'&&p===doc(2))b=Buffer.from(b.toString().replace(/<script.*$/,fixture('exact',doc(1)+'index.html').toString().match(/<script.*$/)[0]))
  if(!html)assert(p.includes(sha(b)))
  const encoded=gzipSync(b,{level:9})
  const row={visit,phase,url:req.url,decoded:b.length,gzip:encoded.length,hash:sha(b),cause:html?'titles and startup binding':js?'registry and controls':'cue IDs for selected course'}
  requests.push(row)
  const sock=req.socket
  res.writeHead(200,{'Content-Type':html?'text/html':js?'text/javascript':'application/octet-stream','Content-Encoding':'gzip','Content-Length':encoded.length,'Cache-Control':'no-store','Connection':'close'})
  res.end(encoded,()=>row.httpResponse=sock.bytesWritten)
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 async function get(u,opts,keep=false){
  const key=String(u)
  assert.equal(new URL(key).origin,origin)
  if(keep&&cache.has(key)){
   const b=cache.get(key)
   assert.equal(opts.integrity,'sha256-'+sha(b,'base64'))
   return b
  }
  const r=await fetch(key,opts);assert.equal(r.status,200)
  const b=Buffer.from(await r.arrayBuffer())
  if(keep)cache.set(key,b)
  return b
 }
 try{
  for(const i of [start,3-start,start]){
   visit++;phase='open'
   const location=new URL(origin+base+doc(i))
   const html=(await get(location)).toString()
   const data=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(x=>x.slice(1)))
   const url=new URL(html.match(/src="([^"]+)"/)[1],location)
   const integrity=html.match(/integrity="([^"]+)"/)[1]
   const hit=cache.has(url.href)
   const script=await get(url,{integrity,redirect:'error'},true)
   const cue=new URL('cues-'+data.cues+'.bin',url)
   const expected=ref(i)
   const hooks=[],listeners=new Set(),play={},stop={},output={},results=[],times=[]
   const scope=vm.createContext({WebAssembly:undefined,TextEncoder,TextDecoder,performance,location,URL,btoa,AbortController,
    process:{env:{},on:k=>hooks.push(k),once:k=>hooks.push(k)},
    document:{querySelector:q=>({'meta[data-course]':{dataset:data},button:play,'#cancel':stop,output})[q]},
    addEventListener:(k,f)=>listeners.add(f),removeEventListener:(k,f)=>listeners.delete(f),
    fetch:(u,opts)=>{assert.equal(u.href,cue.href);return fetch(u,opts)}})
   const module=new vm.SourceTextModule(script.toString(),{context:scope,identifier:url.href,initializeImportMeta:m=>m.url=url.href})
   await module.link(()=>{throw Error('unexpected import')})
   await module.evaluate({timeout:2000})
   assert.deepEqual(hooks,['uncaughtException','beforeExit']);assert.equal(listeners.size,1)
   const matches=arm!=='winner'||i===1
   function capture(j){
    const s=output.textContent
    assert.equal(s===expected[j],matches)
    if(!matches)assert.equal(s,expected[j].replace('|setP',''))
    results.push({hash:sha(s),sample:s.slice(0,52),expected:sha(expected[j])})
   }
   capture(0)
   phase='idle';let waited=0
   if(visit===1){const t=performance.now();await wait(idle+5);waited=performance.now()-t}
   for(const j of [1,2]){
    phase=j===1?'first':'repeat'
    const t=performance.now();await play.onclick({currentTarget:play})
    assert(!play.disabled&&stop.disabled&&module.namespace.playCount()===j)
    times.push(+(performance.now()-t).toFixed(3));capture(j)
   }
   module.namespace.unmount();assert.equal(listeners.size,0)
   visits.push({visit,i,hit,waited,times,matches,hooks,results})
  }
  return {base,arm,start,requests,visits}
 }finally{server.close();server.closeAllConnections()}
}
console.log(JSON.stringify(nodeMeta))
if(process.argv[3]==='serial'){
 for(let j=0;j<2;j++)for(const base of ['/','/repo/'])for(const start of [1,2])
  for(const arm of (j?['shared','exact']:['exact','shared']))console.log(JSON.stringify(await session(base,arm,start)))
}else{
const jobs=[]
for(const base of ['/','/repo/'])for(const arm of ['exact','shared','winner'])for(const start of [1,2])jobs.push(session(base,arm,start))
for(const row of await Promise.all(jobs))console.log(JSON.stringify(row))
}
