import {createServer} from 'node:http'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {SourceTextModule,createContext} from 'node:vm'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const [root,out,delay='30000']=process.argv.slice(2)
const sha=b=>createHash('sha256').update(b).digest('hex')
const get=f=>read(root+'/'+f)
const {samples,unbound,shared}=JSON.parse(get('manifest.json'))
const native=read('seed/native.txt','utf8').trimEnd().split('\n')
function expected(c,v){
 const a='base|shared|setM|setP|setZ'
 let txt=''
 for(let j=0;j<100;j++){
  const val=String((c-1)*100+j)+(j===0&&v===2?'edit':'')
  txt+=' ['+String(10*j).padStart(3,'0')+':'+sha(val)+']'
 }
 const lines=['Course '+c+' '+a,'Ready '+a+'|play|Z'+txt,'Ready '+a+'|play|Z|play|Z'+txt]
 if(c===1&&v===1)assert.deepEqual(lines,native)
 return lines
}
async function session(base,n,c,mode,policy){
 const cache=new Map(),pages=[],requests=[]
 const kind=mode==='baked'?mode:'shared'
 const asset=(c,v)=>samples[kind+c+'-'+v]
 let phase='open',ver=1,active=1,course=c
 const server=createServer((req,res)=>{
  assert(req.url.startsWith(base)&&req.method==='GET')
  const key=req.url.slice(base.length),nav=key==='course/'+course+'/'
  let b,reason,status=200
  const record=asset(course,ver)
  if(nav){
   b=get(kind+course+'-'+ver+'.html')
   assert.equal(sha(b),record.htmlSHA)
   let html=b.toString()
   if(mode==='unbound')html=html.replace(shared,unbound)
   if(policy.startsWith('swap')){
    const other=policy==='swapCourse'?asset(2,ver):asset(course,2)
    html=html.replace(record.payload.slice(5,-4),other.payload.slice(5,-4))
   }
   b=Buffer.from(html);reason='selected titles and route'
  }else if(key.endsWith('.js')){
   assert.equal(key,mode==='unbound'?unbound:record.js)
   b=get(key);reason='runtime, startup, controls'
  }else{
   assert.ok(key.startsWith('cues-')&&!key.includes('/'))
   reason='Play cue IDs'
   if(policy==='prune'&&key!==asset(course,active).payload){status=404;b=Buffer.from('retired')}
   else b=get(key)
  }
  const body=gzipSync(b,{level:9})
  requests.push({phase,active,course,ver,path:req.url,status,reason,bytes:b.length,gzip:body.length,sha:sha(b)})
  res.writeHead(status,{'Content-Type':nav?'text/html':key.endsWith('.js')?'text/javascript':'application/octet-stream','Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':key.endsWith('.js')?'public, max-age=31536000, immutable':'no-store','Connection':'close'})
  res.end(body)
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port, prefix=origin+base
 async function open(){
  const url=prefix+'course/'+course+'/'
  const html=await (await fetch(url)).text()
  assert.equal(html.split('<li>').length,101)
  const jsURL=new URL(html.match(/src="([^"]+)"/)[1],url).href
  assert.ok(jsURL.startsWith(prefix+'course-'))
  const hit=cache.has(jsURL)
  if(!hit){
   const code=await (await fetch(jsURL)).text()
   assert(jsURL.endsWith('-'+sha(code)+'.js'));cache.set(jsURL,code)
  }
  const dataset=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1)))
  const output={},play={disabled:true},cancel={},page={course,ver,hit,events:[],ms:[],bindings:0}
  const want=expected(course,ver)
  Object.defineProperty(output,'textContent',{set(v){page.events.push({phase,hash:sha(v),head:v.split(' [')[0],line:want.indexOf(v)})}})
  const context=createContext({WebAssembly:undefined,TextEncoder,TextDecoder,URL,crypto:globalThis.crypto,performance,setTimeout,clearTimeout,queueMicrotask,console,AbortController,btoa,
   location:new URL(url),fetch:(u,o)=>{assert(u.href.startsWith(prefix+'cues-'));return fetch(u,o)},
   addEventListener:n=>{assert.equal(n,'pagehide');page.bindings++},
   document:{querySelector:q=>({'meta[data-course]':{dataset},'button':play,'#cancel':cancel,'output':output})[q]}
  },{codeGeneration:{strings:false,wasm:false}})
  const m=new SourceTextModule(cache.get(jsURL),{context,identifier:jsURL,initializeImportMeta:o=>o.url=jsURL})
  await m.link(()=>{throw Error('unexpected dependency')});await m.evaluate()
  assert.equal(page.events[0].line,0);assert.equal(page.bindings,1);assert(!play.disabled)
  pages.push(page)
  return async()=>{
   for(const p of ['play','repeat']){
    phase=p;const t=performance.now();await play.onclick()
    assert(!play.disabled&&cancel.disabled);page.ms.push(performance.now()-t)
    if(page.events.at(-1).head.startsWith('Unable'))break
   }
  }
 }
 try{
  const tap=await open()
  phase='idle';const start=performance.now();await sleep(Number(delay)+10)
  const idleMs=performance.now()-start;assert(idleMs>=Number(delay))
  active=2
  await tap()
  if(['retain','prune'].includes(policy)){
   phase='openB';ver=2;const again=await open();active=1;await again()
   if(n>1&&policy==='retain'){phase='nextCourse';ver=1;course=n;await (await open())()}
  }
  phase='tail';await sleep(60)
  return {base,n,c,mode,policy,idleMs,pages,requests}
 }finally{server.close()}
}
const jobs=[]
for(const base of ['/','/repo/']){
 for(const mode of ['baked','shared']){
  for(const n of [1,100,10000])jobs.push(session(base,n,1,mode,'retain'))
  jobs.push(session(base,10000,1,mode,'prune'))
 }
 for(const mode of ['shared','unbound'])for(const policy of ['swapCourse','swapRevision'])jobs.push(session(base,10000,1,mode,policy))
}
const rows=await Promise.all(jobs)
writeFileSync(out,JSON.stringify({versions:process.versions,delay:Number(delay),rows},null,2)+'\n')
for(const r of rows)console.log(r.base,r.n,r.mode,r.policy,r.pages.map(p=>p.events.map(x=>x.line).join(',')).join('/'),r.requests.map(x=>x.gzip).join(','))
