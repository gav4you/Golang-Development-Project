import {share} from './share.mjs'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {setImmediate as tick} from 'node:timers/promises'
const template=read('share.mjs','utf8')
async function mutant(from,to){
 assert.equal(template.split(from).length,2)
 return (await import('data:text/javascript;base64,'+Buffer.from(template.replace(from,to)).toString('base64'))).share
}
const after=await mutant('unlink()\n          group.controller.abort()', 'group.controller.abort()\n          unlink()')
const blind=await mutant('if(live.get(key)===group)live.delete(key)','live.delete(key)')
const bare=await mutant('signal&&AbortSignal.any([signal])','signal')
const url='https://example.invalid/cue'
const d={course:1,revision:1,hash:'a'.repeat(64)}
const result=p=>p.catch(e=>e.name)
function fixture(make=share){
 const calls=[]
 const api=make((u,ref)=>{
  const record={u,...ref,...Promise.withResolvers()}
  calls.push(record)
  return record.promise  // Intentionally ignores cancellation, may return late.
 })
 const join=(ac,x=d,u=url)=>result(api.cues(u,{...x,signal:ac.signal}))
 return {calls,join,api}
}
const ac=()=>new AbortController()
const drained=api=>assert.deepEqual(api.stats(),{pending:0,groups:0,waiters:0})
// Abort listeners run synchronously. A listener on the transport immediately retries.
async function reenter(make){
 const {calls,join,api}=fixture(make)
 const a=ac(),p=join(a)
 await tick()
 let q
 calls[0].signal.addEventListener('abort',()=>{q=join(ac())})
 a.abort()
 await tick()
 assert.equal(await p,'AbortError')
 calls[0].resolve('retired')
 await tick()
 if(calls[1])calls[1].resolve('new')
 const value=await q
 drained(api)
 return value
}
async function cleanAfter(make){
 const {calls,join,api}=fixture(make)
 const a=ac(),p=join(a)
 await tick();a.abort();assert.equal(await p,'AbortError')
 const b=join(ac());await tick()
 calls[0].resolve('retired');await tick()
 const c=join(ac());await tick()
 for(const call of calls.slice(1))call.resolve('new')
 assert.deepEqual(await Promise.all([b,c]),['new','new'])
 drained(api)
 return calls.length
}
async function hidden(make){
 const {calls,join,api}=fixture(make)
 const a=ac()
 a.signal.addEventListener('abort',e=>e.stopImmediatePropagation())
 const p=join(a);await tick();a.abort();await tick()
 const canceled=calls[0].signal.aborted
 calls[0].resolve('old')
 assert.equal(await p,'AbortError');await tick();drained(api)
 return canceled
}
const rows={correct:[await reenter(share),await cleanAfter(share),await hidden(share)],mutants:[await reenter(after),await cleanAfter(blind),await hidden(bare)]}
assert.deepEqual(rows.correct,['new',2,true]);assert.deepEqual(rows.mutants,['retired',3,false])
function* orders(a){
 if(!a.length)yield []
 for(const x of a)for(const tail of orders(a.filter(y=>y!==x)))yield [x,...tail]
}
const counts={}
// Every subset and order of pre-completion cancellations for 1..5 callers.
// Every remaining caller gets the same immutable result.
for(let n=1;n<=5;n++){
 counts[n]=0
 for(let mask=0;mask<2**n;mask++){
  const ids=Array.from({length:n},(_,i)=>i).filter(i=>mask>>i&1)
  for(const order of orders(ids)){
   const {calls,join,api}=fixture()
   const clients=Array.from({length:n},ac)
   const jobs=clients.map(c=>join(c))
   await tick()
   assert.equal(calls.length,1)
   for(const [i,j] of order.entries()){
    clients[j].abort();assert.equal(calls[0].signal.aborted,i+1===n)
    assert.equal(api.stats().waiters,n-i-1)
   }
   calls[0].resolve('ok')
   assert.deepEqual(await Promise.all(jobs),clients.map(c=>c.signal.aborted?'AbortError':'ok'))
   await tick();drained(api);counts[n]++
  }
 }
}
{
 const {calls,join,api}=fixture()
 const clients=Array.from({length:16},ac)
 const jobs=clients.map(c=>join(c))
 assert.equal(await join(ac()),'Busy')
 clients[0].abort();jobs.push(join(ac()))
 const alt=join(ac(),{...d,revision:2})
 assert.equal(await join(ac(),{...d,hash:'b'.repeat(64)}),'Busy')
 assert.equal(await join(ac(),{...d,course:2}),'Busy')
 assert.equal(await join(ac(),d,url+'2'),'Busy')
 await tick();assert.equal(calls.length,2)
 calls[0].resolve('one');calls[1].resolve('two')
 assert.deepEqual(await Promise.all(jobs),['AbortError',...Array(16).fill('one')]);assert.equal(await alt,'two')
 drained(api)
}
{
 const {calls,join,api}=fixture()
 const a=ac(),p=join(a);a.abort()
 assert.equal(await p,'AbortError');assert.equal(await join(a),'AbortError')
 await tick();assert.equal(calls.length,0);drained(api)
}
console.log(JSON.stringify({counts,rows,limit:'16+1, 2+1, recovered',beforeStart:0}))
