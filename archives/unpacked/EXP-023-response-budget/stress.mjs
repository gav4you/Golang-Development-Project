import {arena} from './arena.mjs';
import assert from 'node:assert/strict';
const seed=23017;
let s=seed;
function rand(n){s=(Math.imul(s,1664525)+1013904223)>>>0;return s%n}
const a=arena({capacity:4096,maxActive:32,maxQueue:0});
const open=[],utf=new TextEncoder(),signal=new AbortController().signal;
let released=0,verified=0;
async function finish(){
 const [entry]=open.splice(rand(open.length),1);
 entry.done();
 await entry.task;released++;
}
for(let i=0;i<2000;i++){
 const size=64+rand(1024);
 while(open.length>=32||a.stats().used+size>4096)await finish();
 const body=String(i)+'-雪-🚀-'+String.fromCharCode(65+rand(26)).repeat(size-32);
 const bytes=utf.encode(JSON.stringify(body));
 const {promise,resolve}=Promise.withResolvers();
 const task=a.use(size,signal,async slot=>{
  const n=1+rand(bytes.length-1);
  slot.append(bytes.subarray(0,n));
  await promise;
  slot.append(bytes.subarray(n));
  assert.equal(slot.parse(),body);verified++;
 });
 open.push({task,done:resolve});
 await Promise.resolve();
 assert.equal(a.stats().active,open.length);
}
while(open.length)await finish();
const stats=a.stats();
assert(verified===2000&&released===2000&&stats.clean&&stats.used===0&&stats.peak<=4096&&stats.relocations>0);
console.log(JSON.stringify({seed,released,verified,stats},null,2));
