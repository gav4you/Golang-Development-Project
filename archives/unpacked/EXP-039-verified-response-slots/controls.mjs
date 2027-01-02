import {arena} from './arena.mjs'
// Use identical reservations, queue and deadlines. The prefix control deliberately
// accepts a matching prefix even when the same read already contains excess data.
export function lab(mode,options){
 const a=arena(options)
 return {stats:a.stats,async read(url,{bytes,hash,type,course,revision,signal,timeout=3000}){
  const deadline=AbortSignal.timeout(timeout)
  const stop=signal?AbortSignal.any([deadline,signal]):deadline
  return a.use(bytes,stop,async slot=>{
   const integrity=mode==='sri'?'sha256-'+btoa(String.fromCharCode(...hash.match(/../g).map(h=>parseInt(h,16)))):''
   const r=await fetch(url,{integrity,signal:stop,credentials:'omit',cache:'no-store',redirect:'error'})
   const rd=r.body.getReader()
   let left=bytes
   try{
    if(r.status!==200)throw Error('status')
    if(r.headers.get('content-type')!==(type==='json'?'application/json':'application/octet-stream'))throw Error('type')
    for(;;){
     const {value,done}=await rd.read()
     stop.throwIfAborted()
     if(done)break
     if(mode==='prefix'&&value.length>=left){
      slot.append(value.subarray(0,left));void rd.cancel().catch(()=>{});break
     }
     slot.append(value);left-=value.length
    }
   }catch(e){void rd.cancel().catch(()=>{});throw e}
   finally{rd.releaseLock()}
   if(mode!=='sri')await slot.verify(hash)
   stop.throwIfAborted()
   return slot.finish(type,course,revision)
  })
 }}
}
