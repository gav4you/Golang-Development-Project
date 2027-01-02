// Dedicated in-process inspector session. Only the local lab modules are targets.
import {parentPort as port} from 'node:worker_threads'
import {Session} from 'node:inspector/promises'
import {choose,xy} from './windows.mjs'
import assert from 'node:assert/strict'
port.ref()
const s=new Session()
s.connectToMainThread()
const send=(op,args)=>s.post('Debugger.'+op,args)
const group='d13-local'
let scriptId,active,ids,slots={}
s.on('Debugger.scriptParsed',({params:p})=>{
 if(p.url.startsWith('file:///d13-local/')){
  scriptId=p.scriptId
  port.postMessage({event:'parsed',url:p.url})
 }
})
s.on('Debugger.paused',async({params:p})=>{
 try{
  const top=p.callFrames[0]
  assert.equal(top.location.scriptId,scriptId)
  assert.equal(p.hitBreakpoints.length,1)
  const b=ids.get(p.hitBreakpoints[0])
  assert.deepEqual(xy(top.location),b.point)
  const get=async expression=>{
   const r=await send('evaluateOnCallFrame',{callFrameId:top.callFrameId,expression,objectGroup:group,silent:true,throwOnSideEffect:true})
   if(r.exceptionDetails)throw Error(expression+' '+r.exceptionDetails.exception?.description)
   if(expression==='state')return r.result.value
   assert.equal(r.result.type,'function')
   return r.result.objectId
  }
  const state=await get('state')
  active.hits.push({at:b.point,kind:b.kind,state})
  if(b.kind==='play')active.plays++
  if(active.hits.length>1 && active.plays<2)active.saved.push(await get('handler'))
  if(active.plays===1&&!active.trace)active.trace=await get('Trace')
 }catch(e){active.error=e.stack}
 finally{await send('resume')}
})
async function call(objectId){
 const r=await s.post('Runtime.callFunctionOn',{objectId,functionDeclaration:'function(){return this()}',returnByValue:true,silent:true})
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description)
 assert.equal(r.result.type,'string')
 return r.result.value
}
port.on('message',async m=>{
 try{
  if(m.cmd==='exit'){s.disconnect();port.close();return}
  if(m.cmd==='end'){
   for(const breakpointId of ids.keys())await send('removeBreakpoint',{breakpointId})
   if(active.error)throw Error(active.error)
   assert.equal(active.plays,2)
   port.postMessage({event:'ended',hits:active.hits,points:[...ids.values()],count:active.saved.length})
   return
  }
  if(m.cmd==='probe'){
   const {a,b,c}=slots
   const results=[]
   for(const [target,owner,other] of [[a,a,b],[b,c,c]]){
    const initial=[await call(target.trace),await call(other.trace)]
    const observations=[]
    for(const fn of owner.saved){
     observations.push({returned:await call(fn),intended:await call(target.trace),peer:await call(other.trace)})
    }
    results.push({initial,observations})
   }
   await s.post('Runtime.releaseObjectGroup',{objectGroup:group})
   slots={}
   port.postMessage({event:'results',results})
   return
  }
  ids=new Map()
  active=slots[m.slot]={hits:[],plays:0,saved:[]}
  const loc=([lineNumber,columnNumber])=>({scriptId,lineNumber,columnNumber})
  for(const {lo,hi,kind} of m.targets){
   const r=await send('getPossibleBreakpoints',{start:loc(lo),end:loc(hi),restrictToFunction:true})
   const point=choose(lo,hi,r.locations)
   assert.ok(point,'unresolved '+JSON.stringify({lo,hi,kind,r}))
   const res=await send('setBreakpoint',{location:loc(point)})
   assert.deepEqual(xy(res.actualLocation),point)
   ids.set(res.breakpointId,{point,kind,lo,hi})
  }
  port.postMessage({event:'armed'})
 }catch(e){port.postMessage({event:'error',error:e.stack})}
})
await send('enable')
port.postMessage({event:'ready'})
