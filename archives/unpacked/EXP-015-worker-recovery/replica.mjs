// Pure ESM. One authoritative producer per buffer. Each worker may see the entire scene.
export const PAGE=4096;
export class Replica {
  #data; #dirty=new Set(); #flight=null; #rev=0; #base=0; #epoch=1; #strategy; #reset=false;
  constructor(length,strategy='rotate') {
    if(!Number.isSafeInteger(length)||length<=0||length>0x4000000)throw RangeError('size');
    if(!['rotate','latest','lateClear','full'].includes(strategy))throw RangeError('mode');
    this.#data=new Uint8Array(length);this.#strategy=strategy;
  }
  // Illustrative noncommutative edit. Never expose a mutable reference.
  edit(start,end,increment){
    if(![start,end,increment].every(Number.isSafeInteger)||start<0||end<=start||end>this.#data.length||increment<0||increment>255)throw RangeError('edit');
    for(let i=start;i<end;i++)this.#data[i]=this.#data[i]*3+increment;
    if(this.#strategy==='latest')this.#dirty.clear();
    for(let p=Math.floor(start/PAGE);p<=Math.floor((end-1)/PAGE);p++)this.#dirty.add(p);
    this.#rev++;
  }
  send(port){
    if(this.#flight)throw Error('busy');
    if(!this.#reset && this.#rev===this.#base)return null;
    let spans=[];
    if(this.#reset||this.#strategy==='full')spans=[[0,this.#data.length]];
    else for(const p of [...this.#dirty].sort((a,b)=>a-b)){
      const start=p*PAGE,end=Math.min(start+PAGE,this.#data.length);
      if(spans.at(-1)?.[1]===start)spans.at(-1)[1]=end;
      else spans.push([start,end]);
    }
    const offsets=new Uint32Array(spans.flat());
    const bytes=new Uint8Array(spans.reduce((n,[a,b])=>n+b-a,0));
    let pos=0;
    for(const [a,b] of spans){bytes.set(this.#data.subarray(a,b),pos);pos+=b-a}
    const meta={epoch:this.#epoch,base:this.#base,revision:this.#rev,reset:this.#reset};
    const stats={...meta,payload:bytes.length,indexBytes:offsets.byteLength,spans:spans.length};
    // Only trusted, synchronous native worker ports. No reentrant edits in send.
    port.postMessage({...meta,offsets,bytes},[offsets.buffer,bytes.buffer]);
    if(!this.#data.byteLength)throw Error('detached source');
    this.#flight={...meta,dirty:this.#strategy==='lateClear'?new Set(this.#dirty):null};
    this.#reset=false;
    if(this.#strategy!=='lateClear')this.#dirty=new Set();
    return stats;
  }
  ack(msg){
    const pending=this.#flight;
    if(!pending || pending.epoch!==msg.epoch || pending.revision!==msg.revision || msg.applied!==true)return false;
    if(pending.dirty)for(const p of pending.dirty)this.#dirty.delete(p);
    this.#base=pending.revision; this.#flight=null;return true;
  }
  // Call only after terminating the previous worker. A fresh worker requires the entire state.
  restart(){this.#epoch++;this.#base=0;this.#dirty.clear();this.#flight=null;this.#reset=this.#rev>0}
  copy(){return this.#data.slice()}
}
export function receiver(size,epoch){
 const state=new Uint8Array(size);let head=0;
 return function apply({epoch:e,revision,base,bytes,offsets,reset}){
   if(e!==epoch||head!==base||!Number.isSafeInteger(revision)||revision<=head)throw Error('chain');
   if(!(bytes instanceof Uint8Array)||!(offsets instanceof Uint32Array)||offsets.length%2||
      bytes.byteLength!==bytes.buffer.byteLength||offsets.byteLength!==offsets.buffer.byteLength)throw Error('bounds');
   if(reset && (head!==0||offsets.length!==2||offsets[0]!==0||offsets[1]!==size))throw Error('incomplete reset');
   let n=0,prev=0;
   for(let i=0;i<offsets.length;i+=2){
    const a=offsets[i],b=offsets[i+1];if(a<prev||b<=a||b>size)throw Error('range');
    n+=b-a;prev=b;
   }
   if(n!==bytes.length)throw Error('payload');
   n=0;
   for(let i=0;i<offsets.length;i+=2){
    const a=offsets[i],b=offsets[i+1];state.set(bytes.subarray(n,n+b-a),a);n+=b-a;
   }
   head=revision;
   return state;
 };
}
