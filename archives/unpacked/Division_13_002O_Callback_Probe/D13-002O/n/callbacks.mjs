import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const sha=x=>createHash('sha256').update(x).digest('hex')
const pin=JSON.parse(read('raw/profiles.json'))
const code=k=>read('preview/'+(k==='shared'?'shared':'exact')+'/public/course-'+pin.codes[k][0]+'.js','utf8')
const cue=read('m/prev/app/j/prior/base/seed/native.txt','utf8').split('\n')[1]
const hash=read('preview/shared/public/course/1/index.html','utf8').match(/data-cues="([^"]+)"/)[1]
const body=read('preview/shared/public/cues-'+hash+'.bin')
assert.equal(sha(body),hash)
const origin='http://127.0.0.1:8765/'
async function run(arm,steps,declared){
 const expected=read('archive/'+(steps==='MZ'?'order':'override')+'/native.txt','utf8').trimEnd().split('\n')
 const marks=[],hooks=[],saved=[],play={},stop={},output={},location=new URL('course/1/',origin)
 let requests=0
 const ctx=vm.createContext({WebAssembly:undefined,TextEncoder,TextDecoder,performance,URL,btoa,location,AbortController,
  process:{env:{},on:k=>hooks.push(k),once:k=>hooks.push(k)},
  observe:(f,s)=>{saved.push(f);marks.push(s)},
  document:{querySelector:q=>({button:play,'#cancel':stop,output,'meta[data-course]':{dataset:{course:'1',revision:'1',steps:declared,cues:hash}}})[q]},
  addEventListener(){},removeEventListener(){},
  fetch:async u=>{assert.equal(u.href,origin+'cues-'+hash+'.bin');requests++;return new Response(body)}})
 let script=code(arm==='exact'?steps:'shared')
 if(arm==='var')script=script.replace('for(const label of steps)','for(var label of steps)')
 // Observe registrations with a separate instrumented execution.
 script=script.replace(/^ +handler ?=.*;$/gm,m=>m+'observe(handler,state);')
 const mod=new vm.SourceTextModule(script,{context:ctx,initializeImportMeta:m=>m.url=origin+'entry.js'})
 await mod.link(()=>{throw Error('unexpected import')})
 let error
 try{await mod.evaluate({timeout:2000})}catch(e){error=e.message}
 if(arm==='invalid'){
  assert.equal(error,'unreviewed startup')
  assert.equal(saved.length+requests,0);assert.equal(play.onclick,undefined)
  return {arm,steps,declared,error,hooks}
 }
 assert.equal(error,undefined)
 const outputLines=[output.textContent]
 for(let n=1;n<=2;n++){await play.onclick();outputLines.push(output.textContent)}
 const match=JSON.stringify(outputLines)===JSON.stringify(expected)
 assert.equal(match,arm!=='swapped');assert.equal(requests,1)
 const sequence=arm==='exact'?steps:declared
 let trace='base|shared'
 assert.deepEqual(marks,[...sequence].map(x=>trace+='|set'+x))
 assert.equal(new Set(saved).size,saved.length)
 const retained=saved.map(f=>f().split('|').at(-1)).join('')
 assert.equal(retained,arm==='var'?'Z'.repeat(sequence.length):sequence)
 assert.deepEqual(hooks,['uncaughtException','beforeExit'])
 return {arm,steps,declared,match,marks,retained,hooks,hashes:outputLines.map(sha)}
}
const results=[]
for(const steps of ['MZ','MPZ']){
 for(const arm of ['exact','shared','var'])results.push(await run(arm,steps,steps))
 results.push(await run('swapped',steps,steps==='MZ'?'MPZ':'MZ'))
 for(const bad of [undefined,'','ZM','MZZ','MPZ ','MMZ'])results.push(await run('invalid',steps,bad))
}
console.log(JSON.stringify(results,null,1))
