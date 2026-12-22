import {courses, parts} from './catalog.mjs'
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
// Regenerate one course at a time. Keep the content hashes, not the entire catalog.
function course(c){
 const hash=x=>digest(String(x))
 const lessons=Array.from({length:100},(_,i)=>({id:hash(c*100+i).slice(0,16),title:'Lesson '+(i+1)+' in course '+(c+1),duration:300+parseInt(hash(i+':'+c).slice(0,6),16)%4800,poster:'/img/'+hash('poster'+(100*c+i)).slice(0,16)+'.webp'}))
 return 'export default '+JSON.stringify(lessons)+';'
}
const names=Array.from({length:10000},(_,c)=>{
 const body=course(c)
 if(c<100) assert.equal(body,parts[c])
 return './course-'+digest(body)+'.js'
})
assert.equal(new Set(names).size,names.length)
add(names[0].slice(2),parts[0])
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
async function test(mode,total,changed=false){
 const n=0, paths=names.slice(0,total)
 if(changed) paths[total-1]='./course-'+digest(course(total-1).replace('Lesson 1 in','New lesson in'))+'.js'
 const trace=[],cache=new Map(),modules=new Map()
 let phase='open'
 const context=vm.createContext({document:{getElementById:()=>context.list},list:{textContent:''}})
 const entry=mode==='global'?
 'const files='+JSON.stringify(paths)+';const rows=(await import(files[0])).default;':
 'const rows=(await import('+JSON.stringify(paths[0])+')).default;'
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
 assert.deepEqual(trace.map(t=>t.path),['/repo/index.html','/repo/main.js','/repo/'+names[0].slice(2)])
 phase='play'
 assert.equal(await main.namespace.play(),courses[n][0].id)
 assert.deepEqual(trace.filter(x=>x.phase==='play').map(x=>x.path),['/repo/player.js'])
 const sum=rows=>rows.reduce((a,b)=>a+b.gzip,0)
 const row={mode,total,changed,initialJS:sum(trace.filter(x=>x.phase==='open'&&x.path.endsWith('.js'))),open:sum(trace.filter(x=>x.phase==='open')),idle:sum(trace.filter(x=>x.phase==='idle')),beforePlay:sum(trace.filter(x=>x.phase!=='play')),play:sum(trace.filter(x=>x.phase==='play')),trace}
 results.push(row)
}
try {
 for(let total of [1,100,10000]) for(let mode of ['global','route']) await test(mode,total)
 for(let mode of ['global','route']) await test(mode,10000,true)
 const scoped=results.filter(r=>r.mode==='route')
 for(const r of scoped) {assert.deepEqual(r.trace,scoped[0].trace); assert.ok(r.beforePlay<=150000&&r.initialJS<=50000)}
 const [a,b,c,d]=results.filter(r=>r.mode==='global')
 assert.ok(a.beforePlay<b.beforePlay&&b.beforePlay<c.beforePlay&&c.beforePlay>150000&&c.initialJS>50000)
 assert.notEqual(c.trace[1].sha256,d.trace[1].sha256)
 console.table(results.map(({trace,...summary})=>summary))
 writeFileSync('results.json',JSON.stringify({runtime:process.version,zlib:process.versions.zlib,platform:process.platform,arch:process.arch,sourceHashes:Object.fromEntries(['catalog.mjs','growth.mjs'].map(p=>[p,digest(readFileSync(p))])),unit:'gzip HTTP body bytes',results},null,2)+'\n')
} finally {server.close();server.closeAllConnections()}
