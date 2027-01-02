// Data only. Keep the trusted descriptor outside the response. Never load code here.
import {arena} from './arena.mjs'
export function client(options){
 const budget=arena(options)
 return {stats:budget.stats,read}
 async function read(url,{bytes,hash,type,course,revision,signal,timeout=3000}){
  if(!/^[a-f0-9]{64}$/.test(hash)||typeof hash!=='string'||!['cue','json'].includes(type))throw Error('descriptor')
  if(type==='cue'&&bytes!==3208)throw Error('descriptor')
  const address=String(url)
  const deadline=AbortSignal.timeout(timeout)
  const stop=signal?AbortSignal.any([deadline,signal]):deadline
  return budget.use(bytes,stop,async slot=>{
   const r=await fetch(address,{signal:stop,credentials:'omit',redirect:'error',cache:'no-store'})
   if(!r.body)throw Error('empty')
   const reader=r.body.getReader()
   try{
    if(r.status!==200)throw Error('status')
    const mime=(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()
    if(mime!==(type==='json'?'application/json':'application/octet-stream'))throw Error('type')
    for(;;){
     const {value,done}=await reader.read()
     stop.throwIfAborted()
     if(done)break
     slot.append(value)
    }
   }catch(err){void reader.cancel().catch(()=>{});throw err}
   finally{reader.releaseLock()}
   await slot.verify(hash)
   stop.throwIfAborted()
   return slot.finish(type,course,revision)
  })
 }
}
