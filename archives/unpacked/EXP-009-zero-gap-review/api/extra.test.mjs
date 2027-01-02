import {call,delay} from './api.mjs'
import {call as original} from './original.mjs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const raw=Buffer.from('"雪"')
const big=JSON.stringify('x'.repeat(4096))
let hits={}
const server=createServer((q,r)=>{
 let p=q.url
 hits[p]=(hits[p]||0)+1
 r.setHeader('Content-Type','Application/JSON; charset=utf-8')
 if(p==='/utf'){r.write(raw.subarray(0,2));setTimeout(()=>r.end(raw.subarray(2)),5);return}
 r.setHeader('Content-Type','application/json')
 if(p==='/gzip'){r.setHeader('Content-Encoding','gzip');r.end(gzipSync(big));return}
 if(p==='/chunk'){r.write(big.slice(0,8));setTimeout(()=>r.end(big.slice(8)),5);return}
 if(p==='/malformed'){r.end(Buffer.from([34,255,34]));return}
 if(p==='/reset'){r.writeHead(205);r.end();return}
 if(p==='/retry'){r.writeHead(503,{'Retry-After':'10'});r.end();return}
 r.end(big)
})
server.listen(0,'127.0.0.1');await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const run=(p,opts)=>call(base+p,opts)
const tests=[]
async function test(name,f){await f();tests.push(name)}
try{
 const old=await original(base+'/big',{maxBytes:128})
 assert.equal((await run('/big',{maxBytes:4098})).length,4096)
 assert.equal(old.length,4096)
 for (const path of ['/big','/chunk','/gzip']) await test(path,()=>assert.rejects(run(path,{maxBytes:128}),RangeError))
 await test('split multibyte and MIME case',async()=>assert.equal(await run('/utf',{maxBytes:5}),'雪'))
 await test('one byte short',()=>assert.rejects(run('/utf',{maxBytes:4}),RangeError))
 await test('bad UTF-8',()=>assert.rejects(run('/malformed'),TypeError))
 await test('HEAD',async()=>assert.equal(await run('/head',{method:'HEAD'}),null))
 await test('205',async()=>assert.equal(await run('/reset'),null))
 await test('Retry-After',async()=>{await assert.rejects(run('/retry'),{status:503});assert.equal(hits['/retry'],1)})
 await test('abort pending backoff',async()=>{const c=new AbortController();const p=delay(500,c.signal);c.abort();await assert.rejects(p,{name:'AbortError'})})
 await test('pre-aborted',async()=>{await assert.rejects(run('/absent',{signal:AbortSignal.abort()}),{name:'AbortError'});assert.equal(hits['/absent'],undefined)})
 await test('invalid limit',()=>assert.rejects(run('/absent',{maxBytes:0}),RangeError))
 console.log(JSON.stringify({runtime:process.version,oldIgnoredRequestedLimit:old.length,passed:tests.length,tests},null,2))
}finally{server.close();server.closeAllConnections()}
