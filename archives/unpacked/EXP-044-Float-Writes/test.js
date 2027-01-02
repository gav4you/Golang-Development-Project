function check(t,msg){if(!t)throw Error(msg)}
function decode(s){
 const a=new Uint8Array(s.length/2);
 for(let i=0;i<a.length;i++)a[i]=parseInt(s.slice(i*2,i*2+2),16);
 return new DataView(a.buffer);
}
function numeric(hex,sign){
 const d=decode(hex),n=d.byteLength/16;
 const b=new ArrayBuffer(n*8+16),v=new DataView(b);
 const res={n,direct:0,via:0,wordControl:0,directOnVia:0,goesm:0,goesmVia:0,drop:0,first:null};
 const old=sign?signed:unsigned;
 for(let i=0;i<n;i++){
  const pos=i*16,lo=d.getUint32(pos,true),hi=sign?d.getInt32(pos+4,true):d.getUint32(pos+4,true);
  const x=sign?d.getBigInt64(pos,true):d.getBigUint64(pos,true);
  const a=d.getUint32(pos+8,true),z=d.getUint32(pos+12,true);
  const bad=old(x);
  res.goesm+=bad!==a;res.goesmVia+=$R.r1!==z;
  if(bad!==a&&!res.first)res.first=[String(x),a,bad];
  res.wordControl+=Float32bits(hi*4294967296+lo)!==a;
  const cut=hi>=-2097152&&hi<2097152?hi*4294967296+lo:(hi*2097152+(lo>>>11))*2048;
  res.drop+=Float32bits(cut)!==a;
 }
 for(const mode of ['direct','via']){
  const out=7+4*Math.floor(n/2)+3;
  new Uint8Array(b).fill(171);
  for(let i=0;i<n;i++){
   v.setUint32(7+8*i,d.getUint32(16*i,true),true);
   v.setUint32(11+8*i,d.getUint32(16*i+4,true),true);
  }
  const backup=new Uint8Array(b).slice();
  compact(b,7,out,n,sign,mode);
  for(let i=0;i<b.byteLength;i++)if(i<out||i>=out+4*n)check(v.getUint8(i)===backup[i],'clobbered guard');
  for(let i=0;i<n;i++){
   const got=v.getUint32(out+i*4,true);
   res[mode]+=got!==d.getUint32(16*i+(mode==='direct'?8:12),true);
   if(mode==='direct')res.directOnVia+=got!==d.getUint32(16*i+12,true);
  }
 }
 return res;
}
function overlap(hex){
 const d=decode(hex);
 const stats={layouts:0,elements:0,forward:0,backward:0,address:0,both:0,pivot:0,copy:0,guards:0,first:null};
 function trial(n,src,dst,sign,mode){
  const initial=new Uint8Array(Math.max(src+8*n,dst+4*n)+5).fill(137);
  const v=new DataView(initial.buffer),want=initial.slice(),w=new DataView(want.buffer);
  for(let i=0;i<n;i++){
   const p=((i*193+n*13)%(d.byteLength/16))*16;
   v.setUint32(src+8*i,d.getUint32(p,true),true);
   v.setUint32(src+8*i+4,d.getUint32(p+4,true),true);
  }
  want.set(initial);
  for(let i=0;i<n;i++){
   const p=((i*193+n*13)%(d.byteLength/16))*16;
   w.setUint32(dst+4*i,d.getUint32(p+(mode==='direct'?8:12),true),true);
  }
  function test(f){
   const data=initial.slice();
   f(data.buffer,src,dst,n,sign,mode);
   let wrong=false;
   for(let i=0;i<data.length;i++)if(data[i]!==want[i]){
    if(i<dst||i>=dst+4*n)stats.guards++;
    wrong=true;
   }
   return wrong;
  }
  const a=test(forward),b=test(backward);
  stats.layouts++;stats.elements+=n;stats.forward+=a;stats.backward+=b;
  stats.address+=dst<=src?a:b;
  stats.both+=a&&b;
  stats.pivot+=test(compact);stats.copy+=test(snapshot);
  if(a&&b&&!stats.first)stats.first={n,src,dst,sign,mode,input:Array.from(initial.slice(src,src+8*n)),wanted:Array.from(want.slice(dst,dst+4*n))};
 }
 for(const mode of ['direct','via']){
  for(let n=0;n<=30;n++){
   const src=4*n+7;
   for(let delta=-4*n-2;delta<=8*n+2;delta++)trial(n,src,src+delta,SIGN,mode);
  }
  for(const n of [31,63,127,256,1023,4096]){
   const src=4*n+9;
   for(const k of [-4*n,-3,-1,0,1,3,4,5,7,2*n-1,2*n,2*n+1,4*n-5,4*n-1,4*n,4*n+1,8*n-1,8*n])trial(n,src,src+k,SIGN,mode);
  }
 }
 return stats;
}
function bounds(){
 const a=new ArrayBuffer(32),bytes=new Uint8Array(a).fill(88);let blocked=0;
 function reject(...args){
  let ok=false;try{compact(...args)}catch(e){ok=e instanceof RangeError||e instanceof TypeError}
  check(ok&&bytes.every(x=>x===88),'must reject before writing');blocked++;
 }
 for(const q of [[0,0,5],[1,0,4],[0,17,4],[0,-1,1],[-1,0,1],[0,0,-1],[0,0,1.1],[0,0,NaN],[0,0,2**53],[33,0,0],[0,33,0],[0,0,'1']])reject(a,...q,false,'direct');
 reject(a,0,0,1,0,'via');reject(a,0,0,1,false,'guess');reject(bytes,0,0,1,false,'via');
 compact(a,32,32,0,false,'direct');
 let shared=false,resize=false,detached=false;
 if(typeof SharedArrayBuffer==='function'){reject(new SharedArrayBuffer(8),0,0,1,false,'via');shared=true}
 if(flexible){reject(new ArrayBuffer(8,{maxByteLength:16}),0,0,1,false,'via');resize=true}
 if(ArrayBuffer.prototype.transfer){const b=new ArrayBuffer(8);b.transfer();reject(b,0,0,0,false,'via');detached=true}
 let mixed=false;try{new Float32Array(1).set(new BigUint64Array(1))}catch(e){mixed=e instanceof TypeError}
 check(mixed,'typed set unexpectedly accepted mixed kinds');
 return {blocked,shared,resize,detached,mixed};
}
function grid(hex){
 const d=decode(hex),n=1025**2,b=new ArrayBuffer(n*8),v=new DataView(b);
 const results=[];
 for(const mode of ['direct','via']){
  for(let i=0;i<n;i++){
   const p=i%(d.byteLength/16)*16;
   v.setUint32(i*8,d.getUint32(p,true),true);
   v.setUint32(i*8+4,d.getUint32(p+4,true),true);
  }
  const dst=4*Math.floor(n/2);
  compact(b,0,dst,n,SIGN,mode);
  const emitted=new Uint32Array(b,dst,n);
  let wrong=0,guards=0;
  for(let i=0;i<n;i++){
   const p=i%(d.byteLength/16)*16;
   if(emitted[i]!==d.getUint32(p+(mode==='direct'?8:12),true))wrong++;
  }
  for(let i=0;i<8*n;i++)if(i<dst||i>=dst+4*n){
   const p=Math.floor(i/8)%(d.byteLength/16)*16;
   guards+=v.getUint8(i)!==d.getUint8(p+i%8);
  }
  results.push({mode,n,wrong,guards,bufferBytes:b.byteLength,outBytes:emitted.byteLength});
 }
 return results;
}
function example(){
 const results={};
 for(const f of [forward,backward,compact,snapshot]){
  const b=new ArrayBuffer(32),v=new DataView(b);
  for(let i=0;i<4;i++)v.setUint32(i*8,i+1,true);
  f(b,0,8,4,false,'direct');
  results[f.name]=Array.from(new Float32Array(b,8,4));
 }
 return results;
}
