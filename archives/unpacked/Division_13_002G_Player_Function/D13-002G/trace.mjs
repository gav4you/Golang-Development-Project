import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {SourceTextModule,createContext} from 'node:vm'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const sha=b=>createHash('sha256').update(b).digest('hex')
const [root,out,wait='30000']=process.argv.slice(2),idle=Number(wait)
const cases=['order/bundle','order/split','override/bundle','override/split','override/late','override/omit']
async function trial(base,key,cancel=false){
 const paths=key==='both'?['order/split','override/split']:[key]
 const files=new Map(),requests=[],pages=[],cache=new Map()
 for(const p of paths){
  const folder=root+'/'+p+'/'
  const report=JSON.parse(read(folder+'report.json'))
  for(const [file,item] of Object.entries(report.files)){
   const buf=read(folder+'public/'+file)
   assert.equal(sha(buf),item.sha256)
   if(!file.endsWith('html')&&files.has(file))assert.deepEqual(files.get(file),buf)
   files.set(file.endsWith('html')?p:file,buf)
  }
 }
 let phase='open',page,activePath
 const waiting=Promise.withResolvers(),release=Promise.withResolvers()
 const server=createServer(async(q,r)=>{
  const name=q.url.slice(base.length)
  const nav=name==='course/1/',action=name.startsWith('action-')
  assert.ok(q.url.startsWith(base)&&q.method==='GET')
  const buf=files.get(nav?activePath:name);assert.ok(buf)
  const body=gzipSync(buf,{level:9})
  requests.push({phase,path:q.url,why:nav?'selected lesson list':action?'Play requests Start':'runtime, Open, startup and controls',gzip:body.length,decoded:buf.length,sha256:sha(buf)})
  r.writeHead(200,{'Content-Type':nav?'text/html':'text/javascript','Content-Encoding':'gzip','Content-Length':body.length,'Connection':'close','Cache-Control':'no-store'})
  if(cancel&&phase==='cancel'&&action){waiting.resolve();await release.promise}
  r.end(body)
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 try{
  const prefix='http://127.0.0.1:'+server.address().port+base
  const net=u=>{assert.ok(u.startsWith(prefix));return fetch(u,{redirect:'error'})}
  const context=createContext({WebAssembly:undefined,TextEncoder,TextDecoder,URL,AbortController,crypto:globalThis.crypto,performance,console,setTimeout,clearTimeout,queueMicrotask,
   document:{querySelector:q=>({'button':page.play,'#cancel':page.stop,output:page.output})[q]},
   addEventListener:(type,f)=>{assert.equal(type,'pagehide');page.bindings++}
  },{codeGeneration:{strings:false,wasm:false}})
  function load(u){
   if(!cache.has(u))cache.set(u,(async()=>{
    const response=await net(u);assert.equal(response.status,200)
    const code=await response.text();assert.ok(u.endsWith('-'+sha(code)+'.js'))
    const m=new SourceTextModule(code,{identifier:u,context,initializeImportMeta:m=>{m.url=u},importModuleDynamically:(s,ref)=>load(new URL(s,ref.identifier).href)})
    await m.link(()=>{throw Error('unexpected static import')});await m.evaluate();return m
   })())
   return cache.get(u)
  }
  for(const p of paths){
   activePath=p
   const expected=read('archive/'+p.split('/')[0]+'/native.txt','utf8').trimEnd().split('\n')
   const ui=[],play={disabled:true},stop={disabled:true},output={set textContent(v){ui.push({phase,head:v.split(' [')[0],hash:sha(v),native:v===expected[ui.length]})}}
   page={play,stop,output,ui,bindings:0,path:p,times:[]};pages.push(page)
   const t=performance.now(),url=prefix+'course/1/'
   const html=await (await net(url)).text()
   assert.equal(html.split('<li>').length-1,100)
   await load(new URL(html.match(/src="([^"]+)"/)[1],url).href)
   page.openMs=performance.now()-t
   assert.equal(page.bindings,1);assert.equal(play.disabled,false);assert.equal(ui.length,1)
  }
  phase='idle';const t=performance.now();await sleep(idle+5);const idleMs=performance.now()-t
  assert.ok(idleMs>=idle)
  if(cancel){
   phase='cancel';const pending=page.play.onclick();await waiting.promise
   assert.equal(page.stop.disabled,false);page.stop.onclick();release.resolve();await pending
   assert.equal(page.ui.length,1);assert.equal(page.play.disabled,false)
  }
  for(phase of ['first','repeat']){
   for(const item of pages){
    const tap=performance.now();await item.play.onclick()
    item.times.push(performance.now()-tap)
    assert.equal(item.play.disabled,false)
   }
  }
  for(const item of pages){
   assert.equal(item.ui.length,3)
   assert.ok(item.ui.every(x=>x.native===!['override/late','override/omit'].includes(key)))
   if(key==='override/late')assert.ok(item.ui[1].head.endsWith('|P'))
   else assert.ok(item.ui[1].head.endsWith('|Z'))
  }
  assert.deepEqual(requests.map(x=>x.phase),[...paths.flatMap(()=>['open','open']),...(key.endsWith('bundle')?[]:[cancel?'cancel':'first'])])
  const total=phase=>requests.filter(x=>x.phase===phase).reduce((n,x)=>n+x.gzip,0)
  return {base,key,cancel,idleMs,opening:total('open'),first:total('first'),requests,pages:pages.map(({path,bindings,ui,times,openMs})=>({path,bindings,ui,times,openMs}))}
 }finally{server.close()}
}
const tasks=[]
for(const base of ['/','/repo/']){
 for(const p of [...cases,'both'])tasks.push(trial(base,p))
 for(const p of ['order/split','override/split'])tasks.push(trial(base,p,true))
}
const rows=await Promise.all(tasks)
writeFileSync(out,JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,zlib:process.versions.zlib,idle,rows},null,2)+'\n')
console.table(rows.map(r=>[r.key,r.base,r.cancel,r.opening,r.first,r.pages[0].ui[1].head]))
