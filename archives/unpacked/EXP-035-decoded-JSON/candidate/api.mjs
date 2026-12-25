// Experimental JSON reference. Limit decoded payload bytes independently of Content-Length.
export function delay(ms,signal){
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  function stop(){clearTimeout(timer);reject(signal.reason)}
  const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve()},ms)
  signal.addEventListener('abort',stop,{once:true})
 })
}
function discard(r){if(r.body)void r.body.cancel().catch(()=>{})}
async function readJSON(r,slot,signal,check){
 if(r.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json'){
   discard(r);throw new TypeError('Expected JSON')
 }
 if(!r.body)throw new SyntaxError('Empty JSON document')
 const reader=r.body.getReader()
 try{
  for(;;){
   const {value,done}=await reader.read()
   signal.throwIfAborted()
   if(done)break
   slot.append(value)
  }
 }catch(e){void reader.cancel().catch(()=>{});throw e}
 finally{reader.releaseLock()}
 await slot.verify(check,r.headers)
 signal.throwIfAborted()
 return slot.parse()
}
import {arena} from './arena.mjs'
export function client(options){
 const budget=arena(options)
 return {stats:budget.stats,call}
 async function call(url,{check='sha256',method='GET',body,signal,timeout=3000,maxBytes=1048576}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>16777216)throw new RangeError('Invalid maxBytes')
 if(!['lf','length','sha256'].includes(check))throw new Error('Unknown check')
 const deadline=AbortSignal.timeout(timeout)
 const combined=signal?AbortSignal.any([signal,deadline]):deadline
 return budget.use(maxBytes,combined,async slot=>{
 const verb=method.toUpperCase()
 for(let attempt=1;attempt<=2;attempt++){
  combined.throwIfAborted()
  const r=await fetch(url,{method:verb,signal:combined,redirect:'error',credentials:'omit',
   headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)})
  if(!r.ok){
   discard(r)
   if(verb==='GET'&&attempt===1&&r.status===503&&!r.headers.has('Retry-After')){
    await delay(50,combined);continue
   }
   throw Object.assign(new Error('HTTP '+r.status),{status:r.status,requestId:r.headers.get('X-Request-Id')})
  }
  if(r.status!==200||verb==='HEAD'){discard(r);throw Error('Expected 200 with JSON')}
  return readJSON(r,slot,combined,check)
 }
 })
 }
}
let main
export function call(...args){return (main??=client()).call(...args)}
