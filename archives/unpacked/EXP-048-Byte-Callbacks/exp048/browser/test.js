addEventListener('load',async()=>{
 const out=document.querySelector('#result'),w=new Worker('worker.js');
 const report=[];
 function check(ok,why){if(!ok)throw Error(why)}
 function send(v){return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('timeout')),5000);
  w.onmessage=e=>{clearTimeout(timer);resolve(e.data)};
  w.onerror=e=>{clearTimeout(timer);reject(Error(e.message))};
  ForXBytes.send(w,v,v.length)
 })}
 try{
  const compiled=location.search==='?go';
  if(compiled)await new Promise((ok,no)=>{
   const s=document.createElement('script');s.onload=ok;s.onerror=()=>no(Error('missing compiled.js'));
   s.src='compiled.js';document.head.appendChild(s)
  });
  const dyn=compiled?dynamicEcho:x=>lab.any(x).result;
  const typed=compiled?typedEcho:x=>lab.typed(x).result;
  const other=document.querySelector('iframe').contentWindow.createInput;
  for(const f of [createInput,other])for(const id of ['stream','whole']){
   const v=f(id),dynamic=dyn(v),guarded=ForXBytes.bind(dyn,3208)(v);
   const t=typed(v);
   check(t&&t.buffer!==v.buffer&&t.length===3208&&t.every((x,i)=>x===truth[i]),'typed return');
   check(guarded&&guarded.buffer!==v.buffer&&guarded.buffer.byteLength===3208&&guarded.length===3208&&guarded.every((x,i)=>x===truth[i]),'snapshot');
   const r=await send(v);
   check(r.matches&&r.extent===3208&&r.len===3208&&r.alias&&!r.typedAlias&&r.payload.every((x,i)=>x===truth[i])&&v.length===3208,'worker');
   report.push({id,local:f===createInput,backing:v.buffer.byteLength,dynamic:dynamic===null?'not bytes':dynamic.buffer===v.buffer?'aliases':'separate',worker:r.extent});
  }
  const src=compiled?{view:limited,parent:original}:lab.make('limited');
  const recv=await send(src.view);
  check(recv.extent===4096&&recv.payload.length===4096&&recv.payload.every((x,i)=>x===((i*13+41)&255))&&src.parent.length===12607500,'limited transfer');
  report.push({limited:src.view.buffer.byteLength,copied:(compiled?copied:lab.make('copied').view).buffer.byteLength});
  out.textContent=JSON.stringify({compiled,checks:'finished',report},null,2)
 }catch(e){out.textContent='Unqualified: '+e.message+'\n'+JSON.stringify(report)}finally{w.terminate()}
})
