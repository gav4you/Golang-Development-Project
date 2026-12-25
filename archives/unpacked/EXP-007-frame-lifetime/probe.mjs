// EXP-007: model of one imported video texture per submission. No WebGPU calls.
import assert from 'node:assert/strict'
let output=[]
for (const guarded of [false,true]) {
 let current=0, stale=0, blocked=0, submitted=0, discarded=0
 const jobs=[]
 function scope(callback) {
   const frame=++current
   let open=true, batch=[]
   // Never expose resources or the mutable batch to the caller.
   const api=Object.freeze({draw(){
     if(guarded && !open){blocked++;throw Error('expired lease')}
     if(!open) stale++
     batch.push(frame)
   }})
   try {
     const result=callback(api)
     if(result && typeof result.then==='function'){
       jobs.push(Promise.resolve(result))
       discarded++
       throw Error('synchronous callback required')
     }
     submitted+=batch.length
   } finally {open=false; batch=[]}
 }
 const helper=x=>x.draw()
 scope(x=>helper(x))
 let saved
 scope(x=>{saved=x.draw})
 function check(fn){if(guarded)assert.throws(fn,/expired lease/);else fn()}
 check(saved)
 scope(x=>{jobs.push(Promise.resolve().then(()=>check(x.draw)))})
 scope(x=>{jobs.push(new Promise((resolve,reject)=>setTimeout(()=>{try{check(x.draw);resolve()}catch(e){reject(e)}},0)))})
 const indirect=async x=>{await Promise.resolve(); check(x.draw)}
 assert.throws(()=>scope(x=>{x.draw();return indirect(x)}),/synchronous callback required/)
 let afterFailure
 assert.throws(()=>scope(x=>{afterFailure=x.draw;x.draw();throw Error('abort')}),/abort/)
 check(afterFailure)
 scope(x=>{check(saved);x.draw()})
 await Promise.all(jobs)
 assert.equal(submitted,2)
 assert.equal(discarded,1)
 assert.equal(stale,guarded?0:6)
 assert.equal(blocked,guarded?6:0)
 output.push({guarded,staleAttemptsAcceptedByModel:stale,blocked,validCommandsSubmitted:submitted,asyncBatchesDiscarded:discarded})
}
console.log(JSON.stringify({runtime:process.version,output},null,2))
