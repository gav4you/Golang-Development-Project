import assert from 'node:assert/strict';
import {Tracker,encode,decode} from './codec.mjs';
const view=new Uint8Array(262144);
let cases=0,invalid=0;
function exercise(dirty,size){
 const t=new Tracker(64),src=new Uint8Array(size),copy=src.slice();
 for(const i of dirty){
   t.mark(i);t.mark(i);
   src[i]=1+i%255;
 }
 const plan=t.plan('adaptive');
 const n=encode(plan,src,view);
 decode(copy,view,n,plan.records.length);
 assert.deepEqual(copy,src);
 t.reset();assert.equal(t.free.length,64);
 cases++;return plan;
}
for(let m=1;m<4096;m++){
 const dirty=Array.from({length:12},(_,i)=>i*12*4+(i%4)).filter((_,i)=>m&(1<<i));
 const a=dirty.map(i=>i>>>2);
 const price=list=>8+4*(1+list.at(-1)-list[0]);
 let best=Math.min(price(a),136+4*a.length);
 for(let i=1;i<a.length;i++)best=Math.min(best,price(a.slice(0,i))+price(a.slice(i)));
 assert.equal(exercise(dirty,576).bytes,best);
}
for(let step=1;step<=64;step++){
 const dirty=[];
 for(let i=0;i<8220;i+=step)dirty.push(i);
 dirty.push(4095,4096,8191,8192,8219);
 exercise(dirty,8220);
}
const dirty=[0,4095,...Array.from({length:100},(_,i)=>4096+i*12)];
const plan=exercise(dirty,8192);
assert.equal(plan.masked,1);
const n=plan.bytes,count=plan.records.length;
function reject(data,len,records){
 const s=new Uint8Array(8192).fill(42),was=s.slice();
 assert.throws(()=>decode(s,data,len,records));
 assert.deepEqual(s,was);invalid++;
}
for(let i=0;i<n;i++)reject(view,i,count);
reject(view,n+1,count);reject(view,n,count-1);reject(view,n,count+1);
for(const [k,x] of [[0,1],[4,4100],[12,0],[24,4100],[24,8192]]){
 const b=view.slice();new DataView(b.buffer).setUint32(k,x,true);reject(b,n,count);
}
const empty=view.slice();empty.fill(0,32,160);reject(empty,n,count);
console.log(JSON.stringify({cases,invalid,exhaustive:4095,tail:64,packet:n}));
