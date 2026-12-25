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
async function readJSON(r,limit,signal){
 if(r.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json'){
   discard(r);throw new TypeError('Expected JSON')
 }
 if(!r.body)throw new SyntaxError('Empty JSON document')
 const reader=r.body.getReader()
 let bytes=new Uint8Array(Math.min(4096,limit))
 let n=0
 try{
  for(;;){
   const {value,done}=await reader.read()
   signal.throwIfAborted()
   if(done)break
   if(value.length>limit-n)throw new RangeError('JSON payload limit exceeded')
   if(n+value.length>bytes.length){
    const expanded=new Uint8Array(Math.min(limit,Math.max(bytes.length*2,n+value.length)))
    expanded.set(bytes);bytes=expanded
   }
   bytes.set(value,n);n+=value.length
  }
 }catch(e){void reader.cancel().catch(()=>{});throw e}
 finally{reader.releaseLock()}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n)))
}
export async function call(url,{method='GET',body,signal,timeout=3000,maxBytes=1048576}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>16777216)throw new RangeError('Invalid maxBytes')
 const deadline=AbortSignal.timeout(timeout)
 const combined=signal?AbortSignal.any([signal,deadline]):deadline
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
  if(r.status===204||verb==='HEAD'||r.status===205)return null
  return readJSON(r,maxBytes,combined)
 }
}
