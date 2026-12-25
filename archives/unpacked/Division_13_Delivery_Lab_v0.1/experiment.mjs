import {courses, parts, complete} from './catalog.mjs'
import {createServer, get} from 'node:http'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const digest=data=>createHash('sha256').update(data).digest('hex')
const assets=new Map()
const add=(path,s)=>assets.set('/repo/'+path,gzipSync(s,{level:6}))
add('all.js',complete)
parts.forEach((s,i)=>add('course-'+i+'.js',s))
add('player.js','export const select = item => item.id;')
add('index.html','<!doctype html><title>Course</title><main id="list"></main><script type="module" src="./main.js"></script>')
const server=createServer((req,res)=>{
 const buf=assets.get(req.url)
 if(!buf){res.writeHead(404);res.end();return}
 res.writeHead(200,{'content-encoding':'gzip','content-type':req.url.endsWith('.js')?'text/javascript':'text/html','content-length':buf.length})
 res.end(buf)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const results=[]
async function test(mode,n){
 const trace=[],cache=new Map(),modules=new Map()
 let phase='open'
 const context=vm.createContext({document:{getElementById:()=>context.list},list:{textContent:''}})
 const entry=mode==='whole'?'import all from "./all.js"; const rows=all['+n+'];':
 'import rows from "./course-'+n+'.js";'
 add('main.js',entry+'document.getElementById("list").textContent=JSON.stringify(rows); export async function play(){return (await import("./player.js")).select(rows[0])}')
 const fetchBody=async path=>{
  if(cache.has(path)) return cache.get(path)
  const reply=await new Promise((ok,fail)=>get(origin+path,ok).on('error',fail))
  assert.equal(reply.statusCode,200)
  const chunks=[]
  for await(const c of reply)chunks.push(c)
  const wire=Buffer.concat(chunks)
  const raw=gunzipSync(wire)
  trace.push({phase,path,gzip:wire.length,raw:raw.length,sha256:digest(raw)})
  cache.set(path,raw.toString());return cache.get(path)
 }
 const link=async(spec,ref)=>load(new URL(spec,ref.identifier).pathname)
 const load=async path=>{
  if(modules.has(path))return modules.get(path)
  const m=new vm.SourceTextModule(await fetchBody(path),{identifier:origin+path,context,
   importModuleDynamically:async(spec,ref)=>{const child=await link(spec,ref);await child.link(link);await child.evaluate();return child}})
  modules.set(path,m);return m
 }
 const html=await fetchBody('/repo/index.html')
 const main=await load(new URL(html.match(/src="([^"]+)"/)[1],origin+'/repo/').pathname)
 await main.link(link);await main.evaluate()
 assert.deepEqual(JSON.parse(context.list.textContent),courses[n])
 phase='idle'
 if(mode==='precache') for(let i=0;i<parts.length;i++)await fetchBody('/repo/course-'+i+'.js')
 const prohibited=trace.filter(x=>x.path.endsWith('/all.js')||x.path.endsWith('/player.js')||x.path.includes('/course-')&&x.path!=='/repo/course-'+n+'.js')
 assert.equal(prohibited.length,{whole:1,precache:99,demand:0}[mode])
 assert.ok(!trace.some(x=>x.path.endsWith('/player.js')))
 phase='play'
 assert.equal(await main.namespace.play(),courses[n][0].id)
 assert.deepEqual(trace.filter(x=>x.phase==='play').map(x=>x.path),['/repo/player.js'])
 const sum=rows=>rows.reduce((a,b)=>a+b.gzip,0)
 const row={mode,courseIndex:n,open:sum(trace.filter(x=>x.phase==='open')),idle:sum(trace.filter(x=>x.phase==='idle')),beforePlay:sum(trace.filter(x=>x.phase!=='play')),play:sum(trace.filter(x=>x.phase==='play')),unwanted:prohibited.length,trace}
 results.push(row)
}
try {
 for(let n of [0,49,99])for(let mode of ['whole','precache','demand'])await test(mode,n)
 console.table(results.map(({trace,...summary})=>summary))
 writeFileSync('results.json',JSON.stringify({runtime:process.version,zlib:process.versions.zlib,platform:process.platform,arch:process.arch,sourceHashes:Object.fromEntries(['catalog.mjs','experiment.mjs'].map(p=>[p,digest(readFileSync(p))])),unit:'gzip HTTP body bytes',results},null,2)+'\n')
} finally {server.close();server.closeAllConnections()}
