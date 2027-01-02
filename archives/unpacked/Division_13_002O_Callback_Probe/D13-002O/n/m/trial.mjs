import vm from 'node:vm'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {gzipSync} from 'node:zlib'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const sha=(x,encoding='hex')=>createHash('sha256').update(x).digest(encoding)
const file=(d,p)=>read(d+'/public/'+p)
const html='course/1/index.html',baseDoc=file('prev/preview/page',html).toString(),bound=file('preview',html).toString()
const urlOf=doc=>doc.match(/src="..\/..\/([^"]+)"/)[1]
const entry=urlOf(baseDoc),correct=file('preview',entry),slice=read('prev/plan/slice.js'),old=read('prev/plan/original.js')
const native=read('prev/app/j/prior/base/seed/native.txt','utf8').trimEnd().split('\n')
for(const f of ['native21','native27'])assert.deepEqual(read('prev/app/j/prior/base/seed/'+f+'.txt','utf8').trimEnd().split('\n'),native)
const order=Buffer.from(correct.toString().replace(/^(\$init1)([24])(\(\);)$/gm,(_,a,n,b)=>a+(6-n)+b))
assert.notEqual(sha(order),sha(correct))
const other=urlOf(file('prev/preview/slice',html).toString())
const stale=bound.replace(entry,other).replace(sha(correct,'base64'),sha(slice,'base64'))
const cue='cues-'+bound.match(/data-cues="([^"]+)"/)[1]+'.bin'
assert.equal(entry,'course-'+sha(correct)+'.js')
const scenarios=[
 ['base',baseDoc,correct],['checked',bound,correct],
 ...Object.entries({slice,old,order}).flatMap(([k,b])=>[['name-'+k,baseDoc,b],['check-'+k,bound,b]]),
 ['stale-pair',stale,slice],['first-unchecked',bound,slice],['first-checked',bound,slice]
]
const idle=Number(process.argv[2]??30000)
async function test([name,doc,code],prefix,round){
 const logs=[],events=[],registrations=[],start=performance.now()
 const now=()=>+(performance.now()-start).toFixed(3)
 let phase='open',current,handler,writes=0
 const server=createServer((req,res)=>{
  const route=req.url.slice(prefix.length)
  const role=route==='course/1/'?'html':route===urlOf(doc)?'script':route===cue?'cue':'unexpected'
  const b=role==='html'?Buffer.from(doc):role==='script'?code:role==='cue'?file('preview',cue):Buffer.from('unexpected')
  const body=gzipSync(b,{level:9})
  logs.push({ms:now(),phase,role,url:req.url,method:req.method,sha:sha(b),bytes:b.length,gzip:body.length})
  assert(req.url.startsWith(prefix)&&req.method==='GET'&&role!=='unexpected')
  res.writeHead(200,{'Content-Type':{script:'text/javascript',html:'text/html',cue:'application/octet-stream'}[role],'Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':'no-store'})
  res.end(body)
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 try{
  const location=new URL('http://127.0.0.1:'+server.address().port+prefix+'course/1/')
  async function get(u,opts){
   assert.equal(new URL(u).origin,location.origin)
   return fetch(u,opts)
  }
  const page=await (await get(location)).text()
  const dataset=Object.fromEntries([...page.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1)))
  const src=new URL(page.match(/src="([^"]+)"/)[1],location).href
  const integrity=page.match(/integrity="([^"]+)"/)?.[1]??''
  current=page.match(/<output>([^<]*)/)[1]
  const button={disabled:true,set onclick(f){handler=f;if(f)writes++}},stop={disabled:true}
  const output={set textContent(x){current=x;events.push({ms:now(),hash:sha(x),sample:x.slice(0,54)})}}
  const listeners=new Set()
  const context=vm.createContext({WebAssembly:undefined,performance,URL,location,AbortController,TextEncoder,TextDecoder,btoa,fetch:get,
   process:{env:{},once:k=>registrations.push(k),on:k=>registrations.push(k)},
   document:{querySelector:q=>({button,'#cancel':stop,output,'meta[data-course]':{dataset}})[q]},
   addEventListener:(k,f)=>listeners.add(f),removeEventListener:(k,f)=>listeners.delete(f)})
  // Model one HTML module map for a single URL and type. Real Fetch checks metadata.
  const modules=new Map()
  function lookup(pin){
   if(!modules.has(src))modules.set(src,(async()=>{
    const r=await get(src,{integrity:pin,redirect:'error'})
    assert.equal(r.status,200)
    const m=new vm.SourceTextModule(await r.text(),{context,identifier:src,initializeImportMeta:meta=>meta.url=src})
    await m.link(()=>{throw Error('unexpected import')})
    return m
   })())
   return modules.get(src)
  }
  if(name.startsWith('first-'))void lookup(name==='first-checked'?integrity:'')
  let mod,error
  try{mod=await lookup(integrity)}catch(e){error=String(e.cause||e)}
  if(mod)await mod.evaluate({timeout:2000})
  const blocked=name.startsWith('check-')||name==='first-checked'
  const badOrder=name==='name-order',lost=['name-slice','first-unchecked','stale-pair'].includes(name)
  assert.equal(!mod,blocked)
  if(blocked){
   assert.match(error,/integrity/i)
   assert.equal(events.length+writes+listeners.size+registrations.length,0)
   assert(button.disabled&&stop.disabled&&current.startsWith('Play unavailable.'))
  }else{
   assert.equal(writes,1);assert.equal(listeners.size,1)
   assert.deepEqual(registrations,lost?[]:['uncaughtException','beforeExit'])
   assert.equal(current===native[0],!badOrder)
  }
  const api=mod?Object.keys(mod.namespace):[]
  const times=[]
  const begin=performance.now();phase='idle';await sleep(idle+5)
  const waited=performance.now()-begin
  if(mod)for(let i=1;i<=2;i++){
   phase=i===1?'first':'repeat'
   const t=performance.now();await handler()
   assert(!button.disabled&&stop.disabled&&mod.namespace.playCount()===i)
   times.push(+(performance.now()-t).toFixed(3))
   assert.equal(current===native[i],!badOrder)
   if(badOrder)assert(current.startsWith('Ready base|shared|setZ|setP|setM|play|M'))
  }
  assert.deepEqual(logs.map(x=>[x.phase,x.role]),[['open','html'],['open','script'],...(blocked?[]:[['first','cue']])])
  assert.equal(api.includes('visit'),!blocked&&(lost||name==='name-old'))
  return {round,name,prefix,integrity,waited,blocked,error,registrations,writes,api,events,times,logs}
 }finally{server.close();server.closeAllConnections()}
}
console.log(JSON.stringify({node:process.version,versions:process.versions,inputs:{correct:sha(correct),slice:sha(slice),old:sha(old),order:sha(order)},native:native.map(x=>sha(x)),idle}))
const runs=[]
for(const round of [1,2])for(const prefix of ['/','/repo/'])for(const c of (round===1?scenarios:scenarios.toReversed()))runs.push(test(c,prefix,round))
for(const x of await Promise.all(runs))console.log(JSON.stringify(x))
