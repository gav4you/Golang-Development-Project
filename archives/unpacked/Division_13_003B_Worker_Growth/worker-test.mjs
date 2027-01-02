import {runInNewContext} from 'node:vm'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const scope='https://example.invalid/repo/',db=new Map()
let handler,count=0,body,policy='public'
const response=s=>new Response(s,{headers:{'Content-Type':'text/javascript','Cache-Control':policy}})
const cache={async match(r){return db.get(r.url)?.clone()},async put(r,v){db.set(r.url,v)},async keys(){return [...db.keys()].map(url=>({url}))},async delete(r){return db.delete(r.url)}}
const self={registration:{scope},addEventListener:(k,h)=>{handler=h}}
runInNewContext('const directory=null;\n'+read('cmd/catalog/sw.js','utf8'),{self,caches:{open:async()=>cache},Response,Uint8Array,crypto:globalThis.crypto,fetch:async()=>{count++;return response(body)}})
function invoke(url,method='GET',destination='script'){
 let p
 handler({request:{method,destination,url},respondWith:r=>p=r})
 return p
}
const url=s=>scope+'course-'+hash(s)+'.js'
body='entry'
const key=url(body)
for(const args of [[key+'?a'],[key.replace('/repo/','/')],[key.replace('invalid','invalid.test')],[key,'POST'],[key,'GET','document'],[scope+'api'],[scope+'course/1/']])assert.equal(invoke(...args),undefined)
assert.equal(count,0)
db.set(key,response('wrong'))
assert.equal(await (await invoke(key)).text(),body)
assert.equal(await (await invoke(key)).text(),body)
assert.equal(count,1)
db.clear();body='corrupt'
assert.equal((await invoke(key)).type,'error');assert.equal(db.size,0)
for(policy of ['private','no-store']){
 body='entry';assert.equal(await (await invoke(key)).text(),body);assert.equal(db.size,0)
}
policy='public'
for(let i=0;i<13;i++){body='asset'+i;assert.equal(await (await invoke(url(body))).text(),body)}
assert.equal(db.size,12);assert.ok(!db.has(url('asset0')))
console.log('VM worker: scope, method, destination, query, API bypass, poisoned hit recovery, damaged network rejection, private/no-store and serial eviction checked')
