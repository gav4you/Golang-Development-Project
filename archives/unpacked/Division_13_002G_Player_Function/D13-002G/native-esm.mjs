// Ordinary Node file URL ESM comparison, without a custom import linker.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=process.argv[2], controls=[],bindings=[]
const sha=s=>createHash('sha256').update(s).digest('hex')
let active
globalThis.document={querySelector:q=>active[q]}
globalThis.addEventListener=(k,f)=>{assert.equal(k,'pagehide');bindings.push(f)}
Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false})
globalThis.process=undefined
for(const c of ['order','override']){
 const lines=read('archive/'+c+'/native.txt','utf8').trimEnd().split('\n')
 const dir=resolve(root,c,'split','public')
 const html=read(dir+'/course/1/index.html','utf8')
 const entry=html.match(/course-[a-f0-9]{64}\.js/)[0]
 const url=pathToFileURL(dir+'/'+entry).href
 const events=[]
 active={button:{disabled:true},'#cancel':{},output:{set textContent(s){assert.equal(s,lines[events.length]);events.push(sha(s))}}}
 await import(url);await import(url)
 assert.equal(events.length,1)
 controls.push({c,events,button:active.button})
}
assert.equal(bindings.length,2)
for(const n of [1,0,0,1]){const b=controls[n].button;await b.onclick();assert.equal(b.disabled,false)}
for(const c of controls){assert.equal(c.events.length,3);delete c.button}
console.log(JSON.stringify({bindings:bindings.length,controls},null,2))
