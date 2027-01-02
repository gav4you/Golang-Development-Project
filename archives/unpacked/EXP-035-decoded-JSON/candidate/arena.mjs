// Private response bytes. No view escapes the client.
export function arena({capacity=1048576,maxActive=8,maxQueue=16,compact=true,bypass=0}={}){
  if(![capacity,maxActive,maxQueue,bypass].every(Number.isSafeInteger)||capacity<1||capacity>16777216||maxActive<1||maxQueue<0||bypass<0)throw new RangeError('invalid budget');
  const pool=new Uint8Array(capacity),live=[],queue=[];
  let used=0,peak=0,moved=0,relocations=0,served=0;
  function allocate(n){
    if(live.length>=maxActive||n>capacity-used)return null;
    let pos=0;
    for(const a of live){
      if(a.pos-pos>=n)break;
      pos=a.pos+a.size;
    }
    if(pos+n>capacity){
      if(!compact)return null;
      pos=0;
      for(const a of live){
        if(a.pos!==pos){
          pool.copyWithin(pos,a.pos,a.pos+a.written);
          moved+=a.written;relocations++;a.pos=pos;
        }
        pos+=a.size;
      }
      pool.fill(0,pos);
    }
    const lease={pos,size:n,written:0};
    live.push(lease);live.sort((a,b)=>a.pos-b.pos);
    used+=n;served++;peak=Math.max(peak,used);
    return lease;
  }
  function pump(){
    while(queue.length){
      const head=queue[0];
      if(head.signal.aborted){head.abort();continue}
      let index=0,slot=allocate(head.n);
      if(!slot&&head.skipped<bypass){
        for(let i=1;i<queue.length;i++){
          if(queue[i].signal.aborted)continue;
          slot=allocate(queue[i].n);
          if(slot){head.skipped++;index=i;break}
        }
      }
      if(!slot)return;
      const [item]=queue.splice(index,1);
      item.signal.removeEventListener('abort',item.abort);item.resolve(slot);
    }
  }
  function acquire(n,signal){
    signal.throwIfAborted();
    if(!Number.isSafeInteger(n)||n<1||n>capacity)throw new RangeError('request exceeds arena');
    const slot=queue.length?null:allocate(n);
    if(slot)return slot;
    if(queue.length>=maxQueue)throw Object.assign(Error('response queue full'),{name:'QueueFull'});
    return new Promise((resolve,reject)=>{
      const item={n,signal,resolve,skipped:0,abort(){
        const i=queue.indexOf(item);
        if(i<0)return;
        queue.splice(i,1);signal.removeEventListener('abort',item.abort);
        reject(signal.reason);pump();
      }};
      queue.push(item);signal.addEventListener('abort',item.abort,{once:true});pump();
    });
  }
  async function use(n,signal,action){
    const a=await acquire(n,signal);
    let closed=false;
    try{
      signal.throwIfAborted();
      return await action({
        append(chunk){
          if(closed)throw Error('released');
          if(chunk.length>a.size-a.written)throw new RangeError('JSON payload limit exceeded');
          pool.set(chunk,a.pos+a.written);a.written+=chunk.length;
        },
        async verify(check,headers){
          if(closed)throw Error('released');
          const data=pool.subarray(a.pos,a.pos+a.written);
          if(check==='lf'){
            if(data.at(-1)!==10)throw Error('missing LF');
            return;
          }
          if(headers.get('X-ForX-JSON-Bytes')!==String(a.written))throw Error('decoded length mismatch');
          if(check==='length')return;
          const expected=headers.get('X-ForX-JSON-SHA256');
          if(!expected||!/^[0-9a-f]{64}$/.test(expected))throw Error('missing or malformed digest');
          // Web Crypto snapshots the view. The arena can move while awaiting.
          const hash=await crypto.subtle.digest('SHA-256',data);
          const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
          if(hex!==expected)throw Error('decoded digest mismatch');
        },
        parse(){
          if(closed)throw Error('released');
          const value=pool.subarray(a.pos,a.pos+a.written);
          return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(value));
        }
      });
    }finally{
      closed=true;pool.fill(0,a.pos,a.pos+a.size);
      live.splice(live.indexOf(a),1);used-=n;pump();
    }
  }
  return {use,stats:()=>({capacity,active:live.length,queued:queue.length,used,peak,served,moved,relocations,
    written:live.reduce((v,a)=>v+a.written,0),clean:!live.length&&!pool.some(v=>v!==0)})};
}
