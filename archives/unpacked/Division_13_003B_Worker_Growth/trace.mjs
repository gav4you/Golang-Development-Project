import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {SourceTextModule,createContext,runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const sha=b=>createHash('sha256').update(b).digest('hex')
const expected=read('native.txt','utf8').trimEnd().split('\n')
const [tree,out,wait='30000']=process.argv.slice(2)
const idle=Number(wait),conditional=process.argv[5]!=='full'
assert.ok(idle>=0)
async function test(base,mode,n,c){
 const worker=mode!=='plain',stored=new Map(),visits=[]
 let row,phase,dir,etag,handler,origin
 const server=createServer((req,res)=>{
  assert.equal(req.method,'GET')
  assert.ok(req.url.startsWith(base))
  let file=req.url.slice(base.length)
  assert.match(file,/^(course\/\d+\/|sw\.js|(?:course|action)-[a-f0-9]{64}\.js)$/)
  const sw=file==='sw.js',nav=file.endsWith('/')
  if(nav)file+='index.html'
  if(sw&&mode==='global')file='control-'+n+'.txt'
  const b=read(tree+'/'+dir+'/'+file),id=sha(b),tag='"'+id+'"'
  const match=req.headers['if-none-match']===tag
  const z=gzipSync(b,{level:9})
  const why=sw?'worker check':nav?'navigation + titles':file.startsWith('action')?'Play + cues':'entry + startup'
  row.requests.push({phase,path:req.url,why,status:match?304:200,sha256:id,decoded:match?0:b.length,gzip:match?0:z.length})
  res.setHeader('ETag',tag);res.setHeader('Connection','close')
  res.setHeader('Cache-Control',sw||nav?'no-cache':'public,max-age=31536000,immutable')
  if(match){res.writeHead(304);res.end();return}
  res.writeHead(200,{'Content-Type':nav?'text/html':'text/javascript','Content-Encoding':'gzip','Content-Length':z.length})
  res.end(z)
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 origin='http://127.0.0.1:'+server.address().port
 const scope=origin+base
 const net=(url,opts)=>{assert.ok(url.startsWith(scope));return fetch(url,opts)}
 function install(code){
  const self={registration:{scope},addEventListener(k,f){assert.equal(k,'fetch');handler=f}}
  const caches={async open(key){
   assert.equal(key,'forx-d13-v1:'+scope)
   return {async match(r){return stored.get(r.url)?.clone()},async put(r,v){stored.set(r.url,v)},async keys(){return [...stored.keys()].map(url=>({url}))},async delete(r){return stored.delete(r.url)}}
  }}
  runInNewContext(code,{self,caches,crypto:globalThis.crypto,Response,Uint8Array,fetch:r=>net(r.url)})
  assert.equal(typeof handler,'function')
 }
 async function visit(label){
  dir=label==='edit'?'after':(worker?'worker':'plain')+n
  row={base,mode,n,c,label,requests:[],hits:[],ui:[]};visits.push(row)
  const control=handler
  phase='open'
  const started=performance.now(),url=scope+'course/'+c+'/'
  const html=await (await net(url)).text()
  const titles=Array.from({length:100},(_,i)=>'<li>Lesson '+(i+1)+' in course '+c+'</li>').join('')
  assert.equal(html.split('<ol>')[1].split('</ol>')[0],titles)
  let registration
  const play={},cancel={},output={set textContent(s){row.ui.push(sha(s))}}
  const navigator={serviceWorker:{async register(u,opt){registration={url:String(u),cache:opt.updateViaCache}}}}
  const context=createContext({WebAssembly:undefined,URL,AbortController,navigator,document:{querySelector:q=>({'button':play,'output':output,'#cancel':cancel})[q]},addEventListener(){}},{codeGeneration:{strings:false,wasm:false}})
  const modules=new Map()
  function load(u){
   if(!modules.has(u))modules.set(u,(async()=>{
    const before=row.requests.length
    let intercept
    if(control)control({request:{url:u,method:'GET',destination:'script'},respondWith:p=>intercept=p})
    const r=await (intercept||net(u));assert.equal(r.status,200)
    if(row.requests.length===before)row.hits.push({phase,file:u.slice(scope.length)})
    const code=await r.text();assert.ok(u.endsWith('-'+sha(code)+'.js'))
    const m=new SourceTextModule(code,{identifier:u,context,initializeImportMeta:m=>{m.url=u},importModuleDynamically:(s,ref)=>load(new URL(s,ref.identifier).href)})
    await m.link(()=>{throw Error('unexpected static import')});await m.evaluate();return m
   })())
   return modules.get(u)
  }
  await load(new URL(html.match(/src="([^"]+)"/)[1],url).href)
  const state='base|shared|setM|setZ',cue=Array.from({length:100},(_,i)=>' ['+String(10*i).padStart(3,'0')+':'+sha(String((c-1)*100+i))+']').join('')
  const lines=['Course '+c+' '+state,...[1,2].map(k=>'Ready '+state+'|play|Z'.repeat(k)+cue)]
  if(c===1)assert.deepEqual(lines,expected)
  assert.equal(play.disabled,false);assert.deepEqual(row.ui,[sha(lines[0])])
  row.controlMs=performance.now()-started
  if(worker){
   assert.deepEqual(registration,{url:scope+'sw.js',cache:'none'})
   const res=await net(registration.url,etag&&conditional?{headers:{'If-None-Match':etag}}:{})
   assert.equal(res.status,!conditional||label==='cold'||(label==='edit'&&mode==='global')?200:304)
   if(res.status===200){etag=res.headers.get('etag');install(await res.text())}
  }else assert.equal(registration,undefined)
  const warm=label==='edit'
  assert.equal(row.requests.length,1+Number(!warm)+Number(worker))
  assert.equal(row.hits.length,+warm)
  row.openGzip=row.requests.reduce((s,x)=>s+x.gzip,0)
  row.jsGzip=row.openGzip-row.requests[0].gzip
  row.beforeIdleMs=performance.now()-started
  if(label==='cold'){
   phase='idle';const t=performance.now();await sleep(idle+4);row.idleMs=performance.now()-t;assert.ok(row.idleMs>=idle)
  }
  for(const k of [1,2]){
   phase=k===1?'first':'repeat'
   const t=performance.now();await play.onclick();row[phase+'Ms']=performance.now()-t
   assert.equal(row.ui[k],sha(lines[k]));assert.equal(play.disabled,false)
   if(k===1)row.totalThroughReadyMs=performance.now()-started
  }
  assert.deepEqual(row.ui,lines.map(sha))
  assert.equal(row.hits.length,warm?2:0)
  assert.equal(row.requests.filter(r=>r.phase==='first').length,+!warm)
  assert.ok(!row.requests.some(r=>['idle','repeat'].includes(r.phase)))
  row.firstGzip=row.requests.filter(r=>r.phase==='first').reduce((s,x)=>s+x.gzip,0)
 }
 try{
  await visit('cold')
  if(n===10000&&c===1&&worker){await visit('fill');await visit('edit')}
  return visits
 }finally{server.close()}
}
const tasks=[]
for(const base of ['/','/repo/'])for(const mode of ['plain','stable','global'])for(const n of [1,100,10000])for(const c of new Set([1,Math.ceil(n/2),n]))tasks.push(test(base,mode,n,c))
const rows=(await Promise.all(tasks)).flat()
writeFileSync(out,JSON.stringify({node:process.version,zlib:process.versions.zlib,platform:process.platform,arch:process.arch,idle,conditional,rows},null,1)+'\n')
console.table(rows.filter(x=>x.c===1&&x.base==='/').map(({mode,n,label,openGzip,jsGzip,firstGzip,hits})=>({mode,n,label,openGzip,jsGzip,firstGzip,hits:hits.length})))
