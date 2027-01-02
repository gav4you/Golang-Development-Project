// One owner of a dedicated preview lane. No edits or writes. Caller gets a terminal status.
export function latest(read,paint){
 let active,waiting
 function supersede(){
  if(waiting){waiting.resolve('replaced');waiting=null}
  active?.controller.abort()
 }
 async function pump(){
  if(active||!waiting)return
  const job=active=waiting;waiting=null
  try{
   job.signal.throwIfAborted()
   const value=await read(job.address,job.descriptor)
   job.signal.throwIfAborted()
   paint(value) // synchronous, current only
   job.resolve('shown')
  }catch(error){
   if(job.signal.aborted)job.resolve(job.signal.reason.name)
   else job.reject(error)
  }finally{active=null;void pump()}
 }
 function show(url,options){
  const address=String(url)
  const {course,revision,hash,timeout=3000}=options
  const controller=new AbortController()
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(timeout)])
  return new Promise((resolve,reject)=>{
   supersede()
   waiting={address,descriptor:{course,revision,hash,signal,timeout},controller,signal,resolve,reject}
   void pump()
  })
 }
 return {show,cancel:supersede}
}
