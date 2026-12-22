import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {sendBorrowed} from './seed/exp010/bridge.mjs'
const dir=process.argv[2]
const ctx=vm.createContext({})
for(const f of ['source','runtime'])vm.runInContext(read(dir+'/'+f+'.js','utf8'),ctx)
const {lab,createInput}=ctx
const guard=vm.runInContext('ForXBytes',ctx)
const hash=a=>createHash('sha256').update(a).digest('hex')
const w=new Worker(new URL('./worker.cjs',import.meta.url),{workerData:dir})
const rows=[]
try{
 // EXP-010 used same-realm instanceof checks.
 assert.throws(()=>sendBorrowed({postMessage(){assert.fail()}},createInput('part')),TypeError)
 assert.throws(()=>guard.snapshot(new Uint8Array(new SharedArrayBuffer(2)),2),{name:'TypeError'})
 for(const kind of ['ordinary','limited','copied','spare','whole','stream','fullSibling']){
  for(const mode of ['clone','move','snapshot']){
   let parent,view
   if(kind==='whole'||kind==='stream')parent=view=createInput(kind)
   else if(kind==='fullSibling'){
    const source=lab.make('limited',4096,0,4096);view=source.view;parent=view.subarray(0,16)
   }else({parent,view}=lab.make(kind))
   const expected=Array.from(view),n=expected.length,backing=view.buffer.byteLength
   const prior=[parent.byteLength,view.byteLength]
   const answer=once(w,'message')
   if(mode==='clone')w.postMessage(view)
   if(mode==='move')w.postMessage(view,[view.buffer])
   if(mode==='snapshot')guard.send(w,view,n)
   const [{payload,...r}]=await answer
   const after=[parent.byteLength,view.byteLength]
   assert.deepEqual(payload,expected)
   assert.equal(r.cap,n)
   assert.equal(r.extent,mode==='snapshot'?n:backing)
   assert.ok(r.alias&&!r.typedAlias&&r.matches&&r.typedBacking===n)
   if(mode!=='move'){assert.deepEqual(prior,after);assert.deepEqual(Array.from(view),expected)}
   else{assert.equal(after[1],0);assert.equal(after[0],['copied','spare'].includes(kind)?prior[0]:0)}
   if(mode==='snapshot')assert.deepEqual([r.offset,r.before,r.after],[0,null,null])
   else if(kind==='ordinary'||kind==='limited')assert.deepEqual([r.before,r.after],[171,215])
   rows.push({kind,mode,prior,after,...r,sha256:hash(Buffer.from(payload))})
  }
 }
}finally{await w.terminate()}
write(dir+'/workers.json',JSON.stringify(rows,null,1)+'\n')
console.log('worker results',rows.length)
