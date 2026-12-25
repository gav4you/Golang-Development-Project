// A single exclusive writer owns the store. read() returns a fresh value.
// replace() atomically replaces the whole record or throws. No automatic retries.
// A missing store is never silently initialized for an existing stream.
import {call} from './api.mjs';
export function writer(url,store){
 let busy=false;
 async function step(newEdit){
  if(busy)throw Error('busy');
  busy=true;
  try{
   const s=store.read();
   if(!s||s.url!==url||typeof s.stream!=='string'||!/^([1-9][0-9]{0,18})$/.test(s.seq)||typeof s.seq!=='string')throw Error('reconcile');
   if(newEdit){
    if(s.pending)throw Error('pending');
    if(!Number.isInteger(newEdit.add)||newEdit.add<1||newEdit.add>100)throw Error('range');
    s.pending={stream:s.stream,seq:s.seq,intent:crypto.randomUUID(),add:newEdit.add,prev:s.prev};
    store.replace(s);
   }
   const p=s.pending;
   if(!p)throw Error('empty');
   if(p.seq!==s.seq||p.stream!==s.stream||p.prev!==s.prev)throw Error('reconcile');
   const r=await call(url,{method:'POST',body:p});
   if(r?.stream!==p.stream||r.seq!==p.seq||r.intent!==p.intent||typeof r.next!=='string'||!/^[0-9a-f]{32}$/.test(r.next))throw Error('reconcile');
   const seq=String(BigInt(p.seq)+1n);
   store.replace({url,stream:p.stream,seq,prev:r.next,pending:null,last:r});
   return {seq:r.seq,revision:r.revision,total:r.total};
  }finally{busy=false}
 }
 return {submit:add=>step({add}),resume:()=>step(null)};
}
