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
async function readJSON(r,slot,signal){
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
 return slot.parse()
}
import {arena} from './arena.mjs'
export function client({maxPendingBytes=65536,...options}={}){
 if(!Number.isSafeInteger(maxPendingBytes)||maxPendingBytes<1)throw new RangeError('invalid request budget')
 let pending=0,high=0
 const encoder=new TextEncoder()
 const budget=arena(options)
 return {stats:()=>({...budget.stats(),pending,high}),call}
 async function call(url,{method='GET',body,signal,timeout=3000,maxBytes=1048576}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>16777216)throw new RangeError('Invalid maxBytes')
 const deadline=AbortSignal.timeout(timeout)
 const combined=signal?AbortSignal.any([signal,deadline]):deadline
 combined.throwIfAborted()
 if(typeof method!=='string'||!(typeof url==='string'||url instanceof URL))throw new TypeError('expected method and URL')
 const target=new URL(url,globalThis.document?.baseURI??globalThis.location?.href).href
 const verb=method.toUpperCase()
 if((verb==='GET'||verb==='HEAD')&&body!==undefined)throw new TypeError('body on read')
 // Capture the wire representation before the first yield. Keep cancellation live.
 const json=body===undefined?undefined:JSON.stringify(body)
 if(body!==undefined&&json===undefined)throw new TypeError('no JSON representation')
 body=undefined;url=undefined
 combined.throwIfAborted()
 if(json!==undefined&&json.length>maxPendingBytes-pending)throw new RangeError('pending request bytes')
 const n=json===undefined?0:encoder.encode(json).length
 if(n>maxPendingBytes-pending)throw new RangeError('pending request bytes')
 pending+=n;high=Math.max(high,pending)
 try{
 return await budget.use(maxBytes,combined,async slot=>{
 for(let attempt=1;attempt<=2;attempt++){
  combined.throwIfAborted()
  const r=await fetch(target,{method:verb,signal:combined,redirect:'error',credentials:'omit',
   headers:json===undefined?{}:{'Content-Type':'application/json'},body:json})
  if(!r.ok){
   discard(r)
   if(verb==='GET'&&attempt===1&&r.status===503&&!r.headers.has('Retry-After')){
    await delay(50,combined);continue
   }
   throw Object.assign(new Error('HTTP '+r.status),{status:r.status,requestId:r.headers.get('X-Request-Id')})
  }
  if(r.status===204||verb==='HEAD'||r.status===205)return null
  return readJSON(r,slot,combined)
 }
 })
 }finally{pending-=n}
 }
}
let main
export function call(...args){return (main??=client()).call(...args)}
