// Deterministic local state-machine differential test, no worker timing assumptions.
import assert from 'node:assert/strict';
import {Replica,receiver} from './replica.mjs';
let rng=0x31415926;
function rand(n){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(rng/4294967296*n)}
const report={seed:rng,sequences:0,edits:0,unmodifiedRestarts:0,applied:0,restartsBeforeAck:0,stale:0,finalMatches:0};
for(let t=0;t<256;t++){
 const size=[1,4095,4096,4097,8191,8192,8193,rand(32768)+1][t%8];
 const r=new Replica(size),truth=new Uint8Array(size);
 let epoch=1,accept=receiver(size,epoch);
 function edit(){
   const start=rand(size),end=start+1+rand(size-start),c=rand(256);
   for(let i=start;i<end;i++)truth[i]=(truth[i]+truth[i]+truth[i]+c)&255;
   r.edit(start,end,c);report.edits++;
 }
 function restart(){r.restart();epoch++;accept=receiver(size,epoch)}
 function send(){
   let m;
   const info=r.send({postMessage(x,transfer){m=structuredClone(x,{transfer})}});
   if(!info)return null;
   assert.ok(info.payload<=size);assert.ok(info.spans<=Math.ceil(size/4096));
   return m;
 }
 restart();assert.equal(send(),null);report.unmodifiedRestarts++;
 for(let j=0;j<40;j++){
   for(let n=rand(4);n>0;n--)edit();
   const msg=send();if(!msg)continue;
   const reference=truth.slice();
   for(let i=rand(4);i>0;i--)edit();
   assert.deepEqual(accept(msg),reference);report.applied++;
   const ack={epoch,revision:msg.revision,applied:true};
   if(rand(5)===0){
     restart();report.restartsBeforeAck++;
   }else assert.ok(r.ack(ack));
   assert.equal(r.ack(ack),false);report.stale++;
 }
 edit();
 const final=send();assert.deepEqual(accept(final),truth);
 assert.ok(r.ack({epoch,revision:final.revision,applied:true}));assert.equal(send(),null);
 report.finalMatches++;report.sequences++;
}
console.log(JSON.stringify(report,null,2))
