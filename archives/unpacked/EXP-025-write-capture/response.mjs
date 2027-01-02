import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {client} from './api.mjs';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {gzipSync} from 'node:zlib';
const cap=1048576,unit=cap/4;
const hash=x=>createHash('sha256').update(x).digest('hex');
const source=readFileSync('legacy.mjs','utf8');
assert.equal(hash(source),'2756ecb61698acf98f94e5570ba2d9b2738da4c3d327f03f8b45b109dbcd05b2');
// Measure explicitly live accumulator storage including both sides of the growth copy.
const measured=source.replace(' let n=0',' globalThis.account(bytes.length); let n=0')
 .replace('expanded.set(bytes);','globalThis.account(expanded.length);expanded.set(bytes);globalThis.account(-bytes.length);')
 .replace(' return JSON.parse',' globalThis.account(-bytes.length);return JSON.parse');
const {call:legacy}=await import('data:text/javascript;base64,'+Buffer.from(measured).toString('base64'));
const hostFetch=globalThis.fetch;
const report={node:process.version,undici:process.versions.undici,cap};
async function until(test){
 const start=performance.now();
 while(!test()){if(performance.now()-start>3000)throw Error('barrier timeout');await sleep(1)}
}
function drained(c){
 const s=c.stats();assert(s.clean&&s.active===0&&s.used===0&&s.queued===0&&s.peak<=cap);return s;
}
async function burst(kind){
 const c=kind==='pool'?client({capacity:cap,maxActive:4,maxQueue:4}):null;
 let active=0,peak=0,opened=0;
 const blocks=[],trace=[];
 globalThis.account=delta=>{active+=delta;peak=Math.max(peak,active);trace.push([delta,active])};
 const expected=Array.from({length:8},(_,i)=>String(i).repeat(unit-2));
 // Second chunk is the closing quote. Block EOF until every request has both chunks.
 globalThis.fetch=async url=>{
  const id=Number(new URL(url).pathname.slice(1));opened++;
  let step=0;
  const stream=new ReadableStream({pull(controller){
   if(step++===0)controller.enqueue(new TextEncoder().encode('"'+expected[id]));
   else if(step===2)controller.enqueue(Uint8Array.of(34));
   else return new Promise(resolve=>blocks.push(()=>{controller.close();resolve()}));
  }},{highWaterMark:0});
  return new Response(stream,{headers:{'Content-Type':'application/json'}});
 };
 const receipts=[];
 try{
  const batch=kind==='legacy'?8:4;
  const launch=i=>(c?c.call:legacy)('http://127.0.0.1/'+i,{maxBytes:unit,timeout:5000});
  let work=Array.from({length:c?8:batch},(_,i)=>launch(i));
  for(let b=0;b<8;b+=batch){
   if(b&&kind==='reserved')work.push(...Array.from({length:batch},(_,i)=>launch(b+i)));
   await until(()=>blocks.length===batch);
   receipts.push({opened,waitingForEOF:blocks.length,held:c?c.stats().written:active,queued:c?c.stats().queued:0});
   assert.equal(opened,b+batch);
   blocks.splice(0).forEach(f=>f());
   await Promise.all(work.slice(b,b+batch));
  }
  const data=await Promise.all(work);assert.deepEqual(data,expected);assert.equal(active,0);
  const result={kind,peak:c?drained(c).peak:peak,receipts,trace,values:data.map(hash)};
  assert.equal(result.peak,kind==='legacy'?9*unit-1:kind==='reserved'?5*unit-1:cap);
  return result;
 }finally{globalThis.fetch=hostFetch;delete globalThis.account}
}
report.bursts=[];
for(const mode of ['legacy','reserved','pool'])report.bursts.push(await burst(mode));
const pending=new Map(),hits=[];
const server=createServer((req,res)=>{
 const id=req.url.slice(1);
 hits.push(id);res.setHeader('Content-Type','application/json');
 if(id==='gzip'){
  res.setHeader('Content-Encoding','gzip');return res.end(gzipSync(JSON.stringify('a'.repeat(65536))));
 }
 if(id==='bad')return res.end('{');
 if(id==='quick')return res.end('"ok"');
 const head='"'+id[0].repeat(65535);
 pending.set(id,()=>res.end(':'+id+'"'));res.write(head);
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const want=id=>id[0].repeat(65535)+':'+id;
async function holes(compact){
 const c=client({capacity:cap,compact});
 const ids=['a','b','c','d','e'].map(k=>k+Number(compact));
 const task=i=>c.call(base+ids[i],{maxBytes:i===4?unit*2:unit,timeout:6000});
 const req=[];
 for(let i=0;i<4;i++){
  req.push(task(i));await until(()=>c.stats().written===(i+1)*65536);
 }
 async function finish(i){pending.get(ids[i])();assert.equal(await req[i],want(ids[i]))}
 await finish(0);await finish(2);
 req.push(task(4));
 if(compact)await until(()=>c.stats().written===3*65536);
 const halfway=c.stats();
 assert.equal(halfway.queued,compact?0:1);assert.equal(halfway.moved,compact?131072:0);
 assert.equal(hits.includes(ids[4]),compact);
 await finish(1);
 await until(()=>pending.has(ids[4]));await finish(4);await finish(3);
 return {compact,halfway,end:drained(c),verified:ids};
}
async function cancel(){
 const c=client({capacity:cap,maxQueue:2}),owner=new AbortController(),waiter=new AbortController();
 const start=(id,opts={})=>c.call(base+id,{timeout:6000,...opts});
 const holder=assert.rejects(start('hold',{signal:owner.signal}),{name:'AbortError'});
 await until(()=>c.stats().written===65536);
 const queued=assert.rejects(start('cancelled',{signal:waiter.signal}),{name:'AbortError'});
 const deadline=assert.rejects(start('expired',{timeout:80}),{name:'TimeoutError'});
 await assert.rejects(start('overflow'),{name:'QueueFull'});
 await assert.rejects(start('oversized',{maxBytes:cap+1}),RangeError);
 waiter.abort();await Promise.all([queued,deadline]);
 assert.equal(c.stats().queued,0);
 const next=start('quick');owner.abort();await holder;assert.equal(await next,'ok');
 for(const id of ['cancelled','expired','overflow','oversized'])assert(!hits.includes(id));
 await assert.rejects(start('gzip',{maxBytes:512}),RangeError);
 await assert.rejects(start('bad'),SyntaxError);
 assert.equal(await start('quick'),'ok');
 return drained(c);
}
async function priority(split){
 const bulk=client({capacity:split?3*unit:cap});
 const interactive=split?client({capacity:unit}):bulk;
 const owner='large'+Number(split),behind='waiting'+Number(split);
 const request=(id,n)=>bulk.call(base+id,{maxBytes:n,timeout:6000});
 const a=request(owner,3*unit);await until(()=>bulk.stats().written===65536);
 const b=request(behind,2*unit);assert.equal(bulk.stats().queued,1);
 const start=hits.length;
 const small=interactive.call(base+'quick',{maxBytes:128,timeout:250});
 let outcome;
 try{outcome=await small}catch(e){outcome=e.name}
 assert.equal(outcome,split?'ok':'TimeoutError');
 assert.equal(hits.length-start,split?1:0);
 assert(!hits.includes(behind));assert.equal(bulk.stats().queued,1);
 const before=bulk.stats();
 pending.get(owner)();assert.equal(await a,want(owner));
 await until(()=>pending.has(behind));pending.get(behind)();assert.equal(await b,want(behind));
 if(split)await assert.rejects(request('too-large-for-lane',cap),RangeError);
 else assert.equal(await request('quick',cap),'ok');
 assert(!hits.includes('too-large-for-lane'));
 return {split,outcome,before,bulk:drained(bulk),interactive:split?drained(interactive):null};
}
async function limitedBypass(){
 const c=client({capacity:cap,bypass:1});
 const get=(name,n,timeout=5000)=>c.call(base+name,{maxBytes:n,timeout});
 const a=get('first',3*unit);
 await until(()=>c.stats().written===65536);
 const b=get('second',2*unit);
 const start=hits.length;
 assert.equal(await get('quick',128,1000),'ok');
 await assert.rejects(get('second-small',128,250),{name:'TimeoutError'});
 const passed=hits.slice(start);
 assert.deepEqual(passed,['quick']);
 pending.get('first')();assert.equal(await a,want('first'));
 await until(()=>pending.has('second'));pending.get('second')();assert.equal(await b,want('second'));
 assert.equal(await get('quick',cap),'ok');
 return {passed,second:'expired before fetch',fullSizeAccepted:true,end:drained(c)};
}
try{
 report.holes=[await holes(false),await holes(true)];report.cleanup=await cancel();
 report.priority=[await priority(false),await priority(true)];
 report.bypass=await limitedBypass();
 report.hits=hits;report.gzipBytes=gzipSync(JSON.stringify('a'.repeat(65536))).length;
 console.log(JSON.stringify(report,null,2));
}finally{server.close();server.closeAllConnections()}
