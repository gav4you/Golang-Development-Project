import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
const origin='http://127.0.0.1:8765/'
function button(){
 const b=new EventTarget()
 b.addEventListener('click',e=>{b.last=b.onclick(e)})
 b.tap=()=>{b.dispatchEvent(new Event('click'));return b.last}
 return b
}
async function mount(root,i){
 const play=button(),stop=button(),output={},requests=[]
 const html=read(root+'course/'+i+'/index.html','utf8')
 const dataset=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(x=>x.slice(1)))
 const location=new URL('course/'+i+'/',origin)
 const url=new URL(html.match(/src="([^"]+)"/)[1],location)
 const code=read(root+url.pathname.slice(1),'utf8')
 assert.ok(html.includes('integrity="sha256-'+createHash('sha256').update(code).digest('base64')+'"'))
 const {promise,resolve}=Promise.withResolvers()
 const ctx=vm.createContext({WebAssembly:undefined,TextEncoder,TextDecoder,performance,location,URL,btoa,AbortController,
 process:{env:{},on(){},once(){}},document:{querySelector:q=>({'meta[data-course]':{dataset},button:play,'#cancel':stop,output})[q]},
 addEventListener(){},removeEventListener(){},
 fetch:async (u,opts)=>{
  assert.equal(u.href,origin+'cues-'+dataset.cues+'.bin')
  requests.push({path:u.pathname,signal:opts.signal})
  await promise
  opts.signal.throwIfAborted()
  return new Response(read(root+u.pathname.slice(1)))
 }})
 const mod=new vm.SourceTextModule(code,{context:ctx,initializeImportMeta:m=>m.url=url.href})
 await mod.link(()=>{throw Error('import')})
 await mod.evaluate({timeout:2000})
 return {play,stop,requests,output,resolve,count:mod.namespace.playCount,unmount:mod.namespace.unmount}
}
for(const guarded of [false,true])for(const strategy of ['exact','shared'])for(const course of [1,2])for(const peer of [1,2]){
 const root=(guarded?'':'n/')+'preview/'+strategy+'/public/'
 for(const fault of ['play','stop','local-stop','local-play']){
  const a=await mount(root,course),b=await mount(root,peer)
  const own=a.play.onclick
  if(fault==='play')a.play.onclick=b.play.onclick
  const task=a.play.tap()
  if(fault==='stop'){b.stop.onclick=a.stop.onclick;b.stop.tap()}
  if(fault==='local-stop')a.stop.tap()
  a.resolve();b.resolve();await task
  const row={guarded,strategy,course,peer,fault,targets:[a,b].map(t=>({requested:t.requests.map(r=>r.path),aborted:t.requests.some(r=>r.signal.aborted),committed:t.count(),output:t.output.textContent.split(' [')[0]}))}
  const failed=fault==='play'&&!guarded
  const aborted=fault==='local-stop'||(fault==='stop'&&!guarded)
  assert.deepEqual(row.targets.map(t=>[t.requested.length,t.aborted,t.committed]),[[+(fault!=='play'),aborted,+(fault!=='play'&&!aborted)],[+failed,false,+failed]])
  for(const t of row.targets)assert.equal(t.output.startsWith('Ready '),!!t.committed)
  if(fault==='play'){
   a.play.onclick=own;await a.play.tap()
   assert.equal(a.count(),1)
  }
  console.log(JSON.stringify(row))
  a.unmount();b.unmount()
 }
}
