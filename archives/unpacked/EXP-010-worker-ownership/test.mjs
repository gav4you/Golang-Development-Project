import {sendBorrowed,makeWriter} from './bridge.mjs';
import {inspect} from './observer.mjs';
const fail=s=>{throw Error(s)};
function check(c,s){if(!c) fail(s)}
function rejects(f){let threw=false;try{f()}catch{threw=true}check(threw,'invalid input accepted')}
const node=typeof window==='undefined';
const WorkerClass=node?(await import('node:worker_threads')).Worker:Worker;
const worker=new WorkerClass(new URL('./worker.mjs', import.meta.url),{type:'module'});
function exchange(send){
 return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(null,Error('worker timeout')),10000);
   function finish(v,e){
     clearTimeout(timer);
     if(node){worker.off('message',ok);worker.off('error',err)}
     else worker.onmessage=worker.onerror=null;
     if(e) reject(e);else resolve(v)
   }
   const ok=v=>finish(v),err=e=>finish(null,e);
   if(node){worker.once('message',ok);worker.once('error',err)}
   else{worker.onmessage=e=>ok(e.data);worker.onerror=err}
   try{send(worker)}catch(e){err(e)}
 })
}
const size=12607500, len=4096, pos=6144;
const rows=[];
try{
 for(const mode of ['clone','transfer','exact','owned']){
  const arena=new Uint8Array(size);
  const patch=arena.subarray(pos,pos+len),sibling=arena.subarray(0,16);
  sibling[0]=99;arena[pos-1]=171;arena[pos+len]=215;
  for(let i=0;i<len;i++)patch[i]=(i*13+41)&255;
  const hash=inspect(patch).hash;
  let token;
  let received=await exchange(port=>{
   if(mode==='clone')port.postMessage(patch);
   if(mode==='transfer')port.postMessage(patch,[patch.buffer]);
   if(mode==='exact')sendBorrowed(port,patch);
   if(mode==='owned'){
    token=makeWriter(len);
    for(let i=0;i<len;i++)token.put(i,(i*13+41)&255);
    token.send(port);
   }
  });
  const isolated=['exact','owned'].includes(mode);
  check(received.length===len && received.hash===hash,'data mismatch');
  check(received.backing===(isolated?len:size),'extent');
  check(received.before===(isolated?null:171) && received.after===(isolated?null:215),'outside bytes');
  check(mode==='transfer'?sibling.byteLength===0:sibling[0]===99,'sibling state');
  if(token){rejects(()=>token.put(0,0));rejects(()=>token.send(worker))}
  rows.push({mode,...received,siblingBytes:sibling.byteLength});
 }
 // Counterexample to capability inferred from covering an entire ArrayBuffer.
 const entire=new Uint8Array(128),alias=entire.subarray(22,33);
 check(entire.byteOffset===0 && entire.byteLength===entire.buffer.byteLength,'precondition');
 await exchange(p=>p.postMessage(entire,[entire.buffer]));
 check(alias.byteLength===0,'alias unexpectedly live');
 const badPort={postMessage(){throw Error('injected error')}};
 const token=makeWriter(10);rejects(()=>token.send(badPort));rejects(()=>token.send(worker));
 const original=new Uint8Array([5,4,3]);rejects(()=>sendBorrowed(badPort,original));check(original[0]===5,'failure');
 rejects(()=>sendBorrowed(worker,entire)); rejects(()=>sendBorrowed(worker,new Uint16Array(2)));
 const unsupported=[];
 if(typeof SharedArrayBuffer==='function')rejects(()=>sendBorrowed(worker,new Uint8Array(new SharedArrayBuffer(8))));else unsupported.push('shared');
 if('resizable' in ArrayBuffer.prototype)rejects(()=>sendBorrowed(worker,new Uint8Array(new ArrayBuffer(8,{maxByteLength:16}))));else unsupported.push('resizable');
 let tested=0;
 for(const n of [0,1,2,7,32,127,257,1024,4096,8191]){
  for(const offset of [0,1,63,4096])for(const tail of [0,1,127]){
   const backing=new Uint8Array(n+offset+tail).fill(123);
   const v=backing.subarray(offset,offset+n); v.fill(42);
   const alias=backing.subarray(0); const ref=inspect(v);
   const reply=await exchange(p=>{sendBorrowed(p,v);v.fill(7)});
   check(reply.length===n&&reply.hash===ref.hash&&reply.backing===n&&reply.offset===0,'borrow property');
   check(alias.byteLength===n+offset+tail && (!n||alias[offset]===7),'alias invalidated');
   tested++;
  }
 }
 const result={runtime:node?process.version:navigator.userAgent,syntheticArenaBytes:size,rows,fullExtentAliasBytesAfter:alias.byteLength,borrowedCases:tested,unsupported};
 if(node) console.log(JSON.stringify(result,null,2));else document.querySelector('pre').textContent=JSON.stringify(result,null,2);
}finally{await worker.terminate()}
