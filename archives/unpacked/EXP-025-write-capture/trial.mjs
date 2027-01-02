import {client} from './api.mjs';
import {client as queued} from './queued.mjs';
import {call as legacy} from './legacy.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const out={node:process.version,undici:process.versions.undici,edits:[],echo:[]};
const tmp=await mkdtemp(join(tmpdir(),'fx025-'));
const arrivals=[];
let release;
const server=createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json');
 if(req.url==='/hold'){res.write('"');release=()=>res.end('ok"');return}
 const parts=[];
 for await(const b of req)parts.push(b);
 const body=Buffer.concat(parts).toString();
 arrivals.push({url:req.url,body});
 res.end(JSON.stringify({path:req.url,payload:body}));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const local='http://127.0.0.1:'+server.address().port;
async function stall(c){
 release=null;
 const p=c.call(local+'/hold',{timeout:5000});
 const start=performance.now();
 while(!release||c.stats().written!==1){
   if(performance.now()-start>2500)throw Error('barrier timeout');
   await delay(1);
 }
 return async()=>{release();assert.equal(await p,'ok')};
}
async function writeCase(which,blocked){
 const child=spawn('python3',['server.py',join(tmp,String(out.edits.length)),'guard','none','none'],{stdio:['ignore','pipe','inherit']});
 const exit=once(child,'exit');
 try{
  const [b]=await once(child.stdout,'data');
  const {port,python,sqlite}=JSON.parse(b.toString());
  Object.assign(out,{python,sqlite});
  const base='http://127.0.0.1:'+port;
  const c=which==='snapshot'?client():which==='queued'?queued():{call:legacy};
  const unlock=blocked?await stall(c):null;
  const body={stream:'A',seq:'1',intent:'edit-7',add:7,prev:null};
  const original=JSON.stringify(body);
  const send=v=>c.call(base+'/edit',{method:'POST',body:v});
  const p=send(body);
  body.add=99;
  if(blocked){assert.equal(c.stats().queued,1);await unlock()}
  const first=await p;
  const before=await legacy(base+'/state');
  const retry=await send(JSON.parse(original)).then(r=>({status:200,total:r.total}),e=>({status:e.status}));
  const after=await legacy(base+'/state');
  assert.deepEqual(before,after);
  assert.deepEqual(after,{total:which==='queued'?99:7,effects:1,receipts:1});
  assert.equal(retry.status,which==='queued'?409:200);
  assert.equal(first.total,after.total);
  out.edits.push({which,blocked,expected:7,before,retry,after});
 }finally{child.kill();await exit}
}
class Amount{
 constructor(v){this.raw=v}
 toJSON(){return this.raw}
}
function make(kind){
 const url=new URL(local+'/edit');
 const body={id:'9007199254740993',change:{add:7},label:'שלום'};
 if(kind==='class')body.change=new Amount(7);
 if(kind==='bytes')body.change=Buffer.from([7,8,9]);
 return {url,body,mutate(){
   if(kind==='class')body.change.raw=99;
   if(kind==='bytes')body.change[0]=99;
   if(kind==='nested')body.change.add=99;
   if(kind==='url')url.pathname='/later';
 }};
}
async function echoCase(strategy,kind){
 const c=strategy==='snapshot'?client():queued();
 const unlock=await stall(c);
 const {body,url,mutate}=make(kind);
 const wire=JSON.stringify(body);
 const input=strategy==='shallow'?{...body}:strategy==='clone'?structuredClone(body):body;
 const target=['clone','shallow'].includes(strategy)?url.href:url;
 const p=c.call(target,{method:'POST',body:input});
 mutate();assert.equal(c.stats().queued,1);
 await unlock();const {path,payload}=await p;
 const exact=path==='/edit'&&payload===wire;
 out.echo.push({strategy,kind,wire,payload,path,exact});
 const expected=strategy==='snapshot'||(strategy==='clone'&&['nested','url'].includes(kind))||(strategy==='shallow'&&kind==='url');
 assert.equal(exact,expected);
}
async function bounded(){
 const payload={text:'שלום🚀'};
 const json=JSON.stringify(payload),bytes=Buffer.byteLength(json);
 const c=client({maxPendingBytes:2*bytes,maxQueue:2});
 const send=(name,body,options={})=>c.call(local+'/'+name,{method:'POST',body,...options});
 const before=arrivals.length;
 const unlock=await stall(c);
 const cancel=new AbortController();
 const first=send('one',payload);
 const second=assert.rejects(send('cancel',payload,{signal:cancel.signal}),{name:'AbortError'});
 assert.equal(c.stats().pending,bytes*2);
 await assert.rejects(send('overflow',payload),/pending request bytes/);
 cancel.abort();await second;assert.equal(c.stats().pending,bytes);
 await assert.rejects(send('expired',payload,{timeout:60}),{name:'TimeoutError'});
 const last=send('two',payload);
 await unlock();
 for(const r of await Promise.all([first,last]))assert.equal(r.payload,json);
 const cyc={};cyc.self=cyc;
 for(const x of [cyc,{id:9007199254740993n},()=>1])await assert.rejects(send('bad',x),TypeError);
 let invoked=0;
 const signal=AbortSignal.abort();
 await assert.rejects(send('pre',{toJSON(){invoked++}},{signal}),{name:'AbortError'});
 assert.equal(invoked,0);
 const aborter=new AbortController();
 await assert.rejects(send('during',{toJSON(){aborter.abort();return 'stop'}},{signal:aborter.signal}),{name:'AbortError'});
 const received=arrivals.slice(before).map(a=>a.url);assert.deepEqual(received,['/one','/two']);
 const stats=c.stats();
 assert.equal(stats.pending,0);assert.equal(stats.high,2*bytes);assert(stats.clean);
 out.bounded={utf8Bytes:bytes,units:json.length,received,stats};
}
try{
 for(const which of ['legacy','queued','snapshot'])for(const waiting of which==='legacy'?[false]:[false,true])await writeCase(which,waiting);
 for(const strategy of ['queued','shallow','clone','snapshot'])for(const kind of ['nested','url','class','bytes'])await echoCase(strategy,kind);
 await bounded();
 console.log(JSON.stringify(out,null,2));
}finally{server.close();server.closeAllConnections();await rm(tmp,{recursive:true,force:true})}
