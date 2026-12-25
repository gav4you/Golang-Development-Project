import {Tracker,encode} from './codec.mjs';
const node=typeof self==='undefined';
const Thread=node?(await import('node:worker_threads')).Worker:Worker;
const PAGE=4096;
const T=262144, size=12607500, count=Math.ceil(size/T);
function check(x,msg){if(!x)throw Error(msg)}
async function hash(a){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('')}
export async function trial(mode){
 const [pattern,strategy]=mode.split('/');
 const capacity=strategy==='one'?0:strategy==='wide'?128:64;
 const start=performance.now(), elapsed=()=>Math.round((performance.now()-start)*100)/100;
 const slots=[0,1].map(slot=>({slot,buffer:new ArrayBuffer(T),ticket:null,lost:false}));
 const log={mode,maskBytesPerScene:capacity*128,capacity:slots.length*T,peakInFlight:0,lost:0,refused:0,sent:0,packs:[],commits:[],pauses:[],scenes:[]};
 const threads=new Set();
 function launch(s){
  s.worker=new Thread(new URL('./worker.mjs',import.meta.url),{type:'module'});
  threads.add(s.worker);s.epoch++;s.seq=0;if(s.tracker)s.tracker.reset();else s.tracker=new Tracker(capacity);s.initialized=new Set();s.dirty=new Set(Array.from({length:count},(_,k)=>k));
  s.worker.postMessage({init:true,scene:s.name,size,epoch:s.epoch});
 }
 function init(name,b){
  const s={name,epoch:0,b,src:new Uint8Array(size).fill(b),revision:0,done:false,turns:0,cuts:0,oracle:new Uint8Array(size).fill(b)};
  launch(s);return s;
 }
 function edit(s,p,page=0,at=null){
  const i=p*T+page*PAGE+(at??((s.revision*31)%Math.min(PAGE,size-p*T)));
  s.revision++;s.src[i]=s.src[i]*3+s.revision;
  s.oracle[i]=(3*s.oracle[i]+s.revision)%256;
  s.dirty.add(p);s.tracker.mark(i);
 }
 function matches(slot,m){
  const k=slot.ticket;
  return !!k && ['scene','epoch','seq','revision','slot','seal'].every(x=>m[x]===k[x])&&m.buffer instanceof ArrayBuffer&&m.buffer.byteLength===T;
 }
 function deny(slot,m){check(!matches(slot,m),'false credit');log.refused++}
 function take(s,pause=false){
  const slot=slots.find(x=>!x.lost&&!x.ticket);
  check(slot&&slot.buffer.byteLength===T&&s.dirty.size,'no slot or no work');
  const view=new Uint8Array(slot.buffer);
  let offset=0,n=0,packed=0;
  const plan=s.initialized.size===count?s.tracker.plan(strategy==='wide'?'adaptive':strategy):null;
  if(plan&&s.cuts===0&&s.turns===count){
   log.plans??=[];
   log.plans.push({scene:s.name,bytes:plan.bytes,records:plan.records.length,masked:plan.masked,untrackedMasks:plan.overflow});
  }
  if(plan&&plan.records.length&&plan.bytes<=T){
   n=encode(plan,s.src,view);packed=plan.records.length;
   log.packs.push([s.name,packed,n]);s.dirty.clear();s.tracker.reset();
  }else{
   const p=s.dirty.values().next().value;s.dirty.delete(p);
   offset=p*T;n=Math.min(T,size-offset);
   view.set(s.src.subarray(offset,offset+n));
   for(let j=offset;j<offset+n;j+=PAGE)s.tracker.clear(j/PAGE);
   s.initialized.add(p);
  }
  view.fill(0,n);
  const ticket=slot.ticket={scene:s.name,epoch:s.epoch,seq:++s.seq,revision:s.revision,slot:slot.slot,seal:s.dirty.size===0};
  const expected=ticket.seal?hash(s.oracle):null;
  const response=new Promise((ok,bad)=>{
   const timer=setTimeout(()=>bad(Error('timeout')),Math.max(1,5000-elapsed()));
   const finish=m=>{clearTimeout(timer);
    if(node){s.worker.off('error',fail);check(!s.worker.listenerCount('error'),'listener leak')}
    ok(m)};
   const fail=e=>{clearTimeout(timer);bad(Error(e.message))};
   if(node){s.worker.once('message',finish);s.worker.once('error',fail)}
   else{s.worker.onmessage=e=>finish(e.data);s.worker.onerror=fail}
  });
  s.worker.postMessage({...ticket,offset,n,packed,narrow:true,buffer:slot.buffer,pause},[slot.buffer]);
  check(!slot.buffer.byteLength,'transfer');log.sent++;
  log.peakInFlight=Math.max(log.peakInFlight,slots.filter(x=>x.ticket||x.lost).length*T);
  check(log.peakInFlight<=log.capacity,'budget');
  return {slot,ticket,response,expected};
 }
 async function stop(w){await w.terminate();threads.delete(w)}
 async function finish(s,op){
  const {slot,response,expected,ticket}=op,m=await response;
  check(matches(slot,m),'bad acknowledgement');
  deny(slot,{...m,epoch:m.epoch-1});
  deny(slot,{...m,scene:s.name==='A'?'B':'A'});
  if(m.seq>1)deny(slot,{...m,seq:m.seq-1});
  slot.buffer=m.buffer;slot.ticket=null;deny(slot,m);
  if(ticket.seal){
   const reference=await expected;
   const exact=m.digest===reference;
   log.commits.push({scene:s.name,revision:m.revision,reference,actual:m.digest,exact,ms:elapsed()});
   if(!exact)throw Error('torn snapshot');
   s.cuts++;
   if(s.cuts===2){s.done=true;s.ms=elapsed()}
  }else check(!m.digest,'early publication');
 }
 async function lose(s,op){
  const m=await op.response;
  check(m.paused&&m.copied===T/2,'fault point');log.pauses.push([s.name,m.copied]);
  await stop(s.worker);op.slot.ticket=null;op.slot.lost=true;log.lost+=T;deny(op.slot,m);
 }
 function mutate(s,op){
  if(op.ticket.seal){
   if(!s.cuts)edit(s,count-1);
  }else{
   const pages=pattern==='overflow'?130:pattern==='allX'?65:64;
   for(let j=0;j<pages;j++){
    const p=j%2,page=Math.floor(j/2);
    const region=p+2*Math.floor(page/64),local=page%64;
    if(pattern==='edges'||pattern==='overflow'){
     edit(s,region,local,0);edit(s,region,local,PAGE-1);
    }else if(pattern==='x'||pattern==='allX'){
     const base=region*T+local*PAGE;
     for(let q=(12-base%12)%12;q<PAGE;q+=12)for(let k=0;k<(pattern==='x'?1:4);k++)edit(s,region,local,q+k);
    }else{
     const skip=1024-Number(pattern);
     for(let w=0;w<1024;w++){
      if(w%29===1&&Math.floor(w/29)<skip)continue;
      edit(s,region,local,4*w);
     }
    }
   }
  }
 }
 try{
  const a=init('A',11),b=init('B',71),all=[a,b];
  const x=take(a,true),y=take(b,mode==='exhaust');
  if(mode==='exhaust'){
   await Promise.all([lose(a,x),lose(b,y)]);
   check(slots.every(t=>t.lost),'untracked credit');log.fallback='pool exhausted';
  }else{
   mutate(b,y);b.turns++;
   await Promise.all([lose(a,x),finish(b,y)]);
   edit(a,0);launch(a);
   while(all.some(s=>!s.done)){
    for(const s of all){
     if(s.done)continue;
     if(s.turns>=count*2){s.done=true;s.fallback='rewrite limit';continue}
     const op=take(s);s.turns++;mutate(s,op);await finish(s,op);
    }
   }
  }
  for(const s of all){
   check(await hash(s.src)===await hash(s.oracle),'lost source edit');
   log.scenes.push({name:s.name,source:await hash(s.src),revision:s.revision,turns:s.turns,remaining:s.dirty.size,ms:s.ms,fallback:s.fallback});
  }
  check(slots.every(x=>!x.ticket&&(x.lost||x.buffer.byteLength===T)),'slot leak');
  check(elapsed()<=5000,'time limit');
  log.totalMs=elapsed();return log;
 }finally{await Promise.all([...threads].map(stop))}
}
export async function run(){
 const trials=[];
 for(const m of ['edges/one','edges/two','x/one','x/two','x/adaptive','allX/one','allX/two','allX/adaptive','990/adaptive','991/adaptive','overflow/adaptive','overflow/wide','exhaust'])trials.push(await trial(m));
 return {engine:node?process.version:navigator.userAgent,size,count,trials};
}
