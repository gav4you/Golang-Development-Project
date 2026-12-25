import {ranges} from './layout.mjs';
import {strict as assert} from 'node:assert';
const cap=262144,count=1050625;
let tested=0,fallback=0;
for(const stride of [4,8,12,16,20,24,28,32,36,44,48,52,60,64,68,124,252,260])
 for(const binding of [32,64,128,256])
 for(const page of [1,4096])
 for(const header of [0,4,8,512])
 for(const n of [1,2,Math.floor((cap-header)/stride),Math.floor((cap-header)/stride)+1,21845,21846,43000,43349,100000]){
  const total=n*stride;
  let chunks;
  try{chunks=ranges(total,stride,cap-header,page,binding)}
  catch(e){
   assert.equal(e.message,'reassemble');
   let found=false;
   for(let b=page;b<=cap-header;b+=page)if(b%stride===0&&b%binding===0)found=true;
   assert(!found&&total>cap-header);fallback++;continue;
  }
  let pos=0;
  for(const {offset,size} of chunks){
   assert(offset===pos&&offset%binding===0&&offset%page===0&&offset%stride===0&&size>0&&size<=cap-header&&size%stride===0);
   pos+=size;
  }
  assert.equal(pos,total);tested++;
 }
const plan=n=>ranges(n*12,12,cap,4096,256);
assert.equal(plan(count).length,49);
assert.equal(plan(21505).length,1);
let counter=1;while(plan(counter).length===Math.ceil(counter*12/cap))counter++;
assert.equal(counter,43350);
for(const args of [[13,12,cap,4096,256],[12,0,cap,4096,256],[12,12,8,4096,256]])assert.throws(()=>ranges(...args));
console.log(JSON.stringify({engine:process.version,tested,fallback,firstExtra:counter,chunks:plan(count).length,final:plan(count).at(-1)},null,2));
