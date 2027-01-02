import {decode} from './codec.mjs';
const node=typeof self==='undefined';
const port=node?(await import('node:worker_threads')).parentPort:self;
let state,scene,epoch,seq=0,seen,blocked=false;
async function receive(m){
 if(m.init){
  if(state)throw Error('reinit');
  state=new Uint8Array(m.size);scene=m.scene;epoch=m.epoch;
  seen=new Set();return;
 }
 const {slot,offset,n,packed,buffer,seal,revision}=m;
 if(blocked||scene!==m.scene||epoch!==m.epoch||++seq!==m.seq||
    buffer.byteLength!==262144||n<=0||n>buffer.byteLength||
    (packed ? (!Number.isSafeInteger(packed)||!seal||(!m.narrow&&packed*4100!==n)||m.pause) :
    (offset%buffer.byteLength||n!==Math.min(state.length-offset,buffer.byteLength))))throw Error('chain');
 const view=new Uint8Array(buffer);
 if(view.subarray(n).some(x=>x!==0))throw Error('padding');
 const meta={scene,epoch,seq,slot,revision,seal};
 if(m.pause){
  blocked=true;
  const copied=Math.floor(n/2);
  state.set(view.subarray(0,copied),offset);
  port.postMessage({...meta,paused:true,copied});
  return; // no acknowledgement or second half before deliberate termination
 }
 if(packed){decode(state,view,n,packed);
 }else{state.set(view.subarray(0,n),offset);seen.add(offset)}
 if(seal&&seen.size!==Math.ceil(state.length/buffer.byteLength))throw Error('incomplete');
 const digest=seal?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',state)),v=>v.toString(16).padStart(2,'0')).join(''):null;
 port.postMessage({...meta,digest,buffer},[buffer]);
}
if(node)port.on('message',receive);else self.onmessage=e=>receive(e.data).catch(err=>{throw err});
