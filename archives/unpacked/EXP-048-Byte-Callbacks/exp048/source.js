const cache=new Map();
function load(id){
 if(!cache.has(id)){
  const [factory,edges]=blocks[id], module={exports:{}};
  cache.set(id,module);factory(module,module.exports,key=>load(edges[key]));
 }
 return cache.get(id).exports;
}
const pako=load('inflate.js');
function createInput(id){
 if(id==='stream'||id==='whole'){
  let a;
  if(id==='whole')a=pako.inflate(new Uint8Array(packed));
  else{
   const s=new pako.Inflate();
   s.onData=v=>{if(a)throw Error('extra block');a=v};
   if(!s.push(new Uint8Array(packed),true))throw Error('inflate');
  }
  if(a.length!==truth.length||truth.some((x,i)=>x!==a[i]))throw Error('bad cue');
  return a
 }
 if(id==='part')return new Uint8Array([171,41,54,215]).subarray(1,3);
 if(id==='empty')return new Uint8Array(0);
 if(id==='raw')return new Uint8Array([1,2,3,4]).buffer;
 if(id==='wide')return new Uint16Array([257,65535]);
 if(id==='data')return new DataView(new ArrayBuffer(2));
 if(id==='clamped')return new Uint8ClampedArray([4,5]);
 if(id==='list')return [4,5];
 if(id==='fake')return {[Symbol.toStringTag]:'Uint8Array',length:2,0:41,1:54};
 if(id==='proxy')return new Proxy(new Uint8Array(2),{});
 if(id==='resizable')return new Uint8Array(new ArrayBuffer(2,{maxByteLength:8}));
 if(id==='detached'){let a=new Uint8Array(2);a.buffer.transfer();return a}
 if(id==='nil')return null;
 throw Error(id)
}
