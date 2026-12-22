import {Worker} from 'node:worker_threads'
import {register} from 'node:module'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const [base,dest,dir,delay]=process.argv.slice(2)
assert(['/','/repo/'].includes(base))
const sha=b=>createHash('sha256').update(b).digest('hex')
const native=read('app/j/prior/base/seed/native.txt','utf8').trimEnd().split('\n')
const requests=[],events=[],taps=[],listeners=new Set(),play={},stop={}
let phase='open',current
const host=new Worker(new URL('./server.mjs',import.meta.url),{workerData:{base,dir}})
const [port]=await once(host,'message')
async function mark(p){host.postMessage(p);return (await once(host,'message'))[0]}
register('./app/hooks.mjs',import.meta.url)
globalThis.location=new URL('http://127.0.0.1:'+port+base+'course/1/')
const html=await(await fetch(location)).text()
const dataset=Object.fromEntries([...html.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1)))
const out={set textContent(v){current=v;events.push(sha(v))}}
globalThis.document={querySelector:q=>({'meta[data-course]':{dataset},button:play,'#cancel':stop,output:out})[q]}
globalThis.addEventListener=(k,f)=>{assert.equal(k,'pagehide');listeners.add(f)}
globalThis.removeEventListener=(k,f)=>listeners.delete(f)
globalThis.WebAssembly=undefined
const proc=globalThis.process;globalThis.process=undefined
let m
try{m=await import(new URL(html.match(/src="([^"]+)"/)[1],location).href)}finally{globalThis.process=proc}
assert.equal(current,native[0]);assert.equal(listeners.size,1)
await mark('idle')
const start=performance.now();await sleep(Number(delay)+10);const idle=performance.now()-start
for(let i=1;i<=33;i++){
 if(i<=2)await mark(i===1?'first':'repeat')
 const t=performance.now();await play.onclick()
 assert(!play.disabled&&stop.disabled&&m.playCount()===i&&listeners.size===1)
 const ms=performance.now()-t
 if(i<=2)assert.equal(current,native[i])
 taps.push({i,ms,sha:sha(current),length:current.length})
}
assert.equal(events.length,34)
const clean=events.slice()
const api=Object.keys(m)
m.mount()
const orig=globalThis.fetch
const hold=Promise.withResolvers(),resume=Promise.withResolvers()
globalThis.fetch=async(u,opts)=>{
 const r=await orig(u,opts)
 const bytes=await r.arrayBuffer()
 hold.resolve()
 await resume.promise
 return new Response(bytes)
}
await mark('cancel')
const pending=play.onclick();await hold.promise
stop.onclick();resume.resolve();await pending
assert.equal(m.playCount(),33);assert.equal(current,native[0])
globalThis.fetch=orig
await mark('corrupt')
await play.onclick();assert.equal(current,'Unable to load. Retry Play.');assert.equal(m.playCount(),33)
await mark('retry')
await play.onclick();assert.equal(current,native[1]);assert.equal(m.playCount(),34)
assert(!play.disabled&&stop.disabled&&listeners.size===1)
m.unmount();assert.equal(listeners.size,0)
requests.push(...await mark('done'))
assert.deepEqual(requests.map(r=>r.phase),['open','open','first','cancel','corrupt','retry'])
assert.equal(events.length,37)
writeFileSync(dest,JSON.stringify({base,idle,requests,taps,events,clean,api,versions:process.versions},null,1)+'\n')
console.log(base,idle,taps[0].ms,requests.map(r=>r.gzip))
