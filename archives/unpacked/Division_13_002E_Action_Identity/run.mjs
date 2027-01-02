import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const sum=s=>createHash('sha256').update(s).digest('hex')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const root=process.argv[2], idle=Number(process.argv[3]??30000)
const cases=['order','barrier'], modes=['query','pair','leaf']
const oracle=c=>read('inputs/'+c+'/'+(c==='barrier'?'model.expected':'native.txt'),'utf8').trimEnd().split('\n')
async function visit(mode,base,first,next,cache=new Map(),port=0){
 let phase='open',release=first,trace=[],served=[],bindings=0
 const hits=[]
 const srv=createServer((req,res)=>{
  assert.ok(req.url.startsWith(base))
  const key=req.url.slice(base.length)
  assert.ok(!key.includes('..'))
  const which=mode==='query'?(key.includes('?')?first:release):(key.startsWith('action-')?next:first)
  const body=read(root+'/'+which+'/'+mode+'/'+(key==='course.js'?key+'?v='+which:key))
  const b=gzipSync(body,{level:9})
  served.push([phase,key,b.length])
  res.writeHead(200,{'Connection':'close','Cache-Control':mode!=='query'&&key.endsWith('.js')?'public,max-age=31536000,immutable':'no-store','Content-Length':b.length,'Content-Encoding':'gzip','Content-Type':key.endsWith('.html')?'text/html':'text/javascript'})
  res.end(b)
 })
 srv.listen(port,'127.0.0.1');await once(srv,'listening')
 try{
 const origin='http://127.0.0.1:'+srv.address().port
 async function get(url,why){
  if(cache.has(url)){
   const data=cache.get(url);hits.push({phase,path:url.slice(origin.length),why,sha256:sum(data)});return data
  }
  const r=await fetch(url);assert.equal(r.status,200)
  const b=new Uint8Array(await r.arrayBuffer())
  trace.push({phase,path:url.slice(origin.length),why,decoded:b.length,gzip:Number(r.headers.get('content-length')),sha256:sum(b)})
  const data=new TextDecoder().decode(b)
  if(r.headers.get('cache-control').includes('immutable'))cache.set(url,data)
  return data
 }
 const btn={disabled:true,set onclick(f){bindings++;this.fn=f}},output={}
 const ctx=vm.createContext({document:{querySelector:q=>q==='button'?btn:output},WebAssembly:undefined},{codeGeneration:{wasm:false}})
 const mods=new Map()
 async function link(s,ref,why='static import'){
  const url=new URL(s,ref.identifier).href
  if(!mods.has(url)){
   const m=new vm.SourceTextModule(await get(url,why),{context:ctx,identifier:url,importModuleDynamically:async(s,r)=>{
    const a=await link(s,r,'Play import')
    if(a.status==='unlinked')await a.link((s,r)=>link(s,r))
    if(a.status==='linked')await a.evaluate()
    return a
   }})
   mods.set(url,m)
  }
  return mods.get(url)
 }
 const url=origin+base+'course/1/index.html',html=await get(url,'navigation')
 const entry=await link(html.match(/src="([^"]+)"/)[1],{identifier:url},'entry')
 await entry.link((s,r)=>link(s,r));await entry.evaluate()
 const obs=[output.textContent]
 phase='idle';release=next;const start=performance.now();await delay(idle);const waited=performance.now()-start
 const ms=[]
 for(phase of ['play','repeat']){
  const t=performance.now();await btn.fn();ms.push(performance.now()-t)
  assert.equal(btn.disabled,false);obs.push(output.textContent)
 }
 const matches=obs.map((s,i)=>s===oracle(first)[i])
 assert.deepEqual(served,trace.map(t=>[t.phase,t.path.slice(base.length),t.gzip]))
 assert.equal(trace.filter(t=>['repeat','idle'].includes(t.phase)).length,0)
 assert.equal(bindings,mode==='query'?2:1)
 assert.deepEqual(matches,[true,...Array(2).fill(mode!=='query'||first===next)])
 const bytes=p=>trace.filter(t=>t.phase===p).reduce((n,t)=>n+t.gzip,0)
 return {hits,mode,base,first,next,bindings,matches,observed:obs.map(s=>[s.split(' [')[0],sum(s)]),open:bytes('open'),play:bytes('play'),waited,ms,trace}
 }finally{const closed=once(srv,'close');srv.close();srv.closeAllConnections();await closed}
}
async function warm(mode,base){
 // Replay the previous release's immutable responses under the same URL origin.
 // Rebind the first local ephemeral port for the second visit.
 const cache=new Map()
 const a=await visit(mode,base,'order','order',cache)
 
 const b=await visit(mode,base,'barrier','barrier',cache,Number(new URL(cache.keys().next().value).port))
 assert.equal(b.hits.length,mode==='leaf'?1:0)
 assert.equal(b.play,mode==='leaf'?0:3937)
 return [a,b]
}
const runs=[]
for(const base of ['/','/repo/']){
 for(const mode of modes)for(const a of cases)for(const b of cases)runs.push(visit(mode,base,a,b))
 runs.push(visit('leaf',base,'override','override'))
 for(const mode of ['pair','leaf'])runs.push(warm(mode,base))
}
console.log(JSON.stringify({node:process.version,zlib:process.versions.zlib,visits:(await Promise.all(runs)).flat()},null,2))
