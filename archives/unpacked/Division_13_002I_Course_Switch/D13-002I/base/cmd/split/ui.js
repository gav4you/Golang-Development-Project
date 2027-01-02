const play=document.querySelector('button'),stop=document.querySelector('#cancel'),out=document.querySelector('output');
let active;
function reset(){active=null;play.disabled=false;stop.disabled=true}
function cancel(){if(active){const old=active;reset();old.abort()}}
stop.onclick=cancel;
addEventListener('pagehide',cancel);
out.textContent=Open();
play.onclick=async()=>{
 if(active)return;
 const ticket=active=new AbortController();
 play.disabled=true;stop.disabled=false;
 try{
  const task=await load(ticket.signal);
  if(ticket===active)out.textContent=task();
 }catch(e){if(ticket===active)out.textContent='Unable to load. Retry Play.'}
 finally{if(ticket===active)reset()}
};
reset();
