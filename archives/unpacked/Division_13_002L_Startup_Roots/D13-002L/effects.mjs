import vm from 'node:vm'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const native=read('app/j/prior/base/seed/native.txt','utf8').split('\n')[0]
const results={}
for(const mode of ['original','graph','page','slice']){
 const text=read('plan/'+mode+'.js','utf8')
 const observed=results[mode]={}
 for(const profile of ['plain','shim','noBigUint64','trace']){
  const effects=[],calls=[],button={},cancel={},output={}
  const scope={WebAssembly:undefined,TextEncoder,TextDecoder,URL,performance:{now(){effects.push('clock');return 100}},
   location:{pathname:'/course/1/'},document:{querySelector:k=>({'meta[data-course]':{dataset:{course:'1',revision:'1',cues:'0'.repeat(64)}},button,'#cancel':cancel,output})[k]},
   addEventListener(k){effects.push('listener:'+k)},mark:n=>calls.push(n)}
  if(profile==='shim')scope.process={env:{},once(k,f){effects.push('once:'+k+':'+f.name)},on(k,f){effects.push('on:'+k+':'+f.name)}}
  if(profile==='noBigUint64')scope.BigUint64Array=undefined
  const code=profile==='trace'?text.replace(/function (\$init\d+|flushTypes|crashOnUncaught|watchDeadlock|Install[MPZ]|runtime_envs|mount|Open|setIfaceProto)\([^)]*\)\s*\{/g,(m,n)=>m+'mark("'+n+'");'):text
  let error=null
  const module=new vm.SourceTextModule(code,{context:vm.createContext(scope),initializeImportMeta:m=>m.url='http://127.0.0.1/course.js'})
  await module.link(()=>{throw Error('unexpected import')})
  try{await module.evaluate({timeout:2000})}catch(e){error=e.name+': '+e.message}
  if(profile==='noBigUint64'&&mode!=='slice')assert.match(error,/BigUint64Array/)
  else {assert.equal(error,null);assert.equal(output.textContent,native)}
  observed[profile]={effects,calls,error,opening:output.textContent??null}
 }
}
assert.deepEqual(results.original,results.graph)
assert.deepEqual(results.original,results.page)
assert.notDeepEqual(results.original.shim.effects,results.slice.shim.effects)
assert.equal(results.original.plain.opening,results.slice.plain.opening)
console.log(JSON.stringify(results,null,1))
