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
 if(packed&&m.narrow){
  const dv=new DataView(buffer),pages=new Set();let j=0;
  for(let i=0;i<packed;i++){
   if(j+8>n)throw Error('short index');
   const a=dv.getUint32(j,true),b=dv.getUint32(j+4,true),page=Math.floor(a/4096);
   if(b<=a||b>state.length||Math.floor((b-1)/4096)!==page||pages.has(page)||j+8+b-a>n)throw Error('span');
   pages.add(page);state.set(view.subarray(j+8,j+8+b-a),a);j+=8+b-a;
  }
  if(j!==n)throw Error('extra bytes');
 }else if(packed){
  const dv=new DataView(buffer),pages=new Set();
  for(let j=0;j<n;j+=4100){
   const off=dv.getUint32(j,true);
   if(off%4096||off>=state.length||pages.has(off))throw Error('page');
   pages.add(off);const len=Math.min(state.length-off,4096);
   if(view.subarray(j+4+len,j+4100).some(x=>x))throw Error('tail');
   state.set(view.subarray(j+4,j+4+len),off);
  }
 }else{state.set(view.subarray(0,n),offset);seen.add(offset)}
 if(seal&&seen.size!==Math.ceil(state.length/buffer.byteLength))throw Error('incomplete');
 const digest=seal?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',state)),v=>v.toString(16).padStart(2,'0')).join(''):null;
 port.postMessage({...meta,digest,buffer},[buffer]);
}
if(node)port.on('message',receive);else self.onmessage=e=>receive(e.data).catch(err=>{throw err});
