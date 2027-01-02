import {writeFileSync as write,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const out=join(process.argv[2],'tags');mkdirSync(out,{recursive:true})
const site='(tag,v)=>tag`cue:\\n${v}!`'
const source='"use strict";module.exports=['+site+','+site+'];'
write(join(out,'fixture.cjs'),source)
function test(pair){
 const owners=new WeakMap(), seen=[]
 const collected=[]
 for(const i of [0,1,0,1])for(const j of [0,1]){
  const label='AB'[i]+j
  function tag(arr,x){
   if(!Object.isFrozen(arr)||!Object.isFrozen(arr.raw)||arr.raw[0]!=='cue:\\n'||arr[0]!=='cue:\n'||arr[1]!=='!'||x!==seen.length)throw Error('template contents')
   if(!owners.has(arr))owners.set(arr,label)
   if(!collected.includes(arr))collected.push(arr)
   return owners.get(arr)
  }
  seen.push(pair[i][j](tag,seen.length))
 }
 return {sameExports:pair[0]===pair[1],sites:collected.length,seen}
}
const tmp=mkdtempSync(join(tmpdir(),'forx-tags-')),req=createRequire(join(tmp,'app.cjs'))
try{
 for(const i of ['A','B'])write(join(tmp,i+'.cjs'),source)
 const native=test([req('./A.cjs'),req('./B.cjs')])
 const factory='function(){const module={};'+source+'return module.exports}'
 const bodies={
  duplicate:'[('+factory+')(),('+factory+')()]',
  separateInstances:'(()=>{const f='+factory+';return [f(),f()]})()',
  freshClosures:'(()=>{const make=()=>'+factory+';return [make()(),make()()]})()',
  oneSitePerCopy:'(()=>{const f=s=>[(t,v)=>s(t,v),(t,v)=>s(t,v)];return [f('+site+'),f('+site+')]})()',
  perCopyAndSite:'(()=>{const f=(s0,s1)=>[(t,v)=>s0(t,v),(t,v)=>s1(t,v)];return [f('+site+','+site+'),f('+site+','+site+')]})()'
 }
 const results={native}
 for(const [key,expr] of Object.entries(bodies)){
  const js='('+test.toString()+')('+expr+')'
  const r=runInNewContext(js,{WebAssembly:undefined},{contextCodeGeneration:{strings:false,wasm:false}})
  results[key]=r;write(join(out,key+'.js'),js)
  assert.equal(JSON.stringify(r)===JSON.stringify(native),['duplicate','perCopyAndSite'].includes(key))
 }
 write(join(out,'observed.json'),JSON.stringify(results,null,2)+'\n')
 console.log(results)
}finally{rmSync(tmp,{recursive:true,force:true})}
