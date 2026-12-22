// Public, immutable reads only. One instance per app. Supply a bounded,
// deadline-aware, verifying read function. Never share mutable objects here.
export function share(read) {
  const live=new Map()
  let pending=0
  function stats(){return {groups:live.size,pending,waiters:[...live.values()].reduce((s,g)=>s+g.users.size,0)}}
  const busy=()=>Object.assign(new Error('busy'),{name:'Busy'})
  async function cues(url,{course,revision,hash,signal}) {
    // Trusted descriptor. The URL is a primitive absolute string.
    if(typeof url!=='string'||typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash)
      ||![course,revision].every(n=>Number.isInteger(n)&&n>=1&&n<=4294967295))throw TypeError('descriptor')
    signal?.throwIfAborted()
    const key=JSON.stringify([url,course,revision,hash])
    const stop=signal&&AbortSignal.any([signal])
    let group=live.get(key)
    if(!group){
      if(pending>=2)throw busy()
      group={controller:new AbortController(),users:new Set()}
      live.set(key,group)
      pending++
      const upstream=group.controller.signal
      // Register the first user before starting any work that could reenter.
      Promise.resolve().then(()=>{
        upstream.throwIfAborted()
        return read(url,{course,revision,hash,signal:upstream,timeout:3000})
      }).then(value=>finish(true,value),err=>finish(false,err))
    }
    if(group.users.size>=16)throw busy()
    function unlink(){
      if(live.get(key)===group)live.delete(key)
    }
    function finish(ok,value){
      pending--
      unlink()
      for(const user of group.users)user.settle(ok,value)
    }
    return new Promise((resolve,reject)=>{
      const user={settle(ok,value){
        if(!group.users.delete(user))return
        stop?.removeEventListener('abort',cancel)
        if(stop?.aborted)reject(stop.reason)
        else if(ok)resolve(value)
        else reject(value)
      }}
      function cancel(){
        user.settle(false,stop.reason)
        if(!group.users.size){
          unlink()
          group.controller.abort()
        }
      }
      group.users.add(user)
      stop?.addEventListener('abort',cancel,{once:true})
      if(stop?.aborted)cancel()
    })
  }
  return {cues,stats}
}
