import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Worker} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Replica,receiver,PAGE} from './replica.mjs';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url)));
const size=read('scene.json').position_bytes;
const ids=read('trace.json').simulated_replay.latest.rendered_indices;
const digest=b=>createHash('sha256').update(b).digest('hex');
const start=(size,epoch)=>new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{size,epoch}});
const edits=(i,dense)=>{
 if(dense)return [[0,size,1+i]];
 const where=PAGE*(101+i*41);
 const list=[[where,where+PAGE,i+1],[32,56,13+i]];
 if(i%5===0)list.push([PAGE-9,PAGE+3,2*i+1]);
 if(i%7===0)list.push([size-12,size,33+i]);
 return list;
};
async function experiment(mode,dense=false,kill=-1){
 let epoch=1,w=start(size,epoch),snap=new Replica(size,mode);
 const truth=Buffer.alloc(size),log=[];let revision=0,staleRejected=0;
 function advance(from,to){
   for(let i=from;i<=to;i++)for(const [a,b,c] of edits(i,dense)){
     for(let j=a;j<b;j++)truth[j]=(truth[j]*3+c)%256;
     snap.edit(a,b,c);revision++;
   }
 }
 try{
  advance(0,0);
  for(let k=0;k<ids.length;k++){
    const expected=digest(truth);
    const reply=once(w,'message');const info=snap.send(w);
    assert.equal(info.revision,revision);assert.ok(info.payload<=size);
    assert.throws(()=>snap.send(w),/busy/);
    assert.equal(snap.ack({epoch,revision:revision+1,applied:true}),false);
    if(k+1<ids.length)advance(ids[k]+1,ids[k+1]);
    const [ack]=await reply;
    const row={...info,pose:ids[k],matches:expected===ack.digest,expected,received:ack.digest};
    if(k===kill){
      // Physically receive, deliberately withhold acknowledgement. New replica starts empty.
      row.withheld=true;await w.terminate();w=start(size,++epoch);snap.restart();
      assert.equal(snap.ack(ack),false);staleRejected++;
    }else{
      assert.ok(snap.ack(ack));assert.equal(snap.ack(ack),false);
    }
    log.push(row);
  }
  assert.equal(snap.send(w),null);assert.equal(digest(snap.copy()),digest(truth));
  return {mode,dense,kill,revision,staleRejected,batches:log.length,
    mismatched:log.filter(r=>!r.matches).length,finalMatch:log.at(-1).matches,
    payload:log.reduce((n,r)=>n+r.payload,0),indexBytes:log.reduce((n,r)=>n+r.indexBytes,0),
    maxPayload:Math.max(...log.map(r=>r.payload)),log};
 }finally{await w.terminate()}
}
function checks(){
 const s=new Replica(8);s.edit(1,3,7);
 assert.throws(()=>s.send({postMessage(){throw Error('fail')}}),/fail/);
 let msg;s.send({postMessage(m){msg=m}});
 const apply=receiver(8,1);
 assert.throws(()=>apply({...msg,base:1}),/chain/);
 assert.throws(()=>apply({...msg,offsets:new Uint32Array([0,9])}),/range/);
 assert.throws(()=>apply({...msg,bytes:new Uint8Array(1)}),/payload/);
 assert.deepEqual(apply(msg),new Uint8Array([0,7,7,0,0,0,0,0]));
 assert.throws(()=>apply(msg),/chain/);
 // ABA: a stale reply for the SAME revision must not release credit in a fresh epoch.
 s.restart();s.send({postMessage(m){msg=m}});
 assert.equal(s.ack({epoch:1,revision:1,applied:true}),false);
 assert.throws(()=>s.send({}),/busy/);
 assert.equal(s.ack({epoch:2,revision:1,applied:true}),true);
 // Reset of an empty source and receiver has no edits to apply.
 const blank=new Replica(4);blank.restart();assert.equal(blank.send({}),null);
}
checks();
const results=[];
for(const mode of ['full','latest','lateClear','rotate'])results.push(await experiment(mode));
results.push(await experiment('rotate',false,12),await experiment('rotate',true));
const [full,last,late,rot,reset,dense]=results;
assert.ok(!full.mismatched && last.mismatched && late.mismatched && !rot.mismatched);
assert.ok(rot.payload+rot.indexBytes<full.payload/10);
assert.ok(!reset.mismatched && reset.log[13].reset && reset.log[13].payload===size);
assert.ok(!dense.mismatched && dense.payload===full.payload);
console.log(JSON.stringify({runtime:process.version,size,results},null,2));
