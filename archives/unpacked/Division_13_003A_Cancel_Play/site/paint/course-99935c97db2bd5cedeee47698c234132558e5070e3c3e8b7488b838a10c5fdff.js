let g8=null;
function g7(){g11+="|F";return g11;}
function g1(){return g8();}
function g2(){g11+="|setM";g8=g9;}
function g4(){g11+="|setZ";g8=g12;}
function g3(){g11+="|setP";g8=g10;}
function g9(){g11+="|M";return g11;}
function g12(){g11+="|Z";return g11;}
function g10(){g11+="|P";return g11;}
let g11="";
function g5(){g11+="|registered";return "ok";}
function g6(){return g11;}
function g0(){g11+="|play";}
g11="base";
g8=g7;
(()=>{g11+="|shared";})();
(()=>{g2();})();
(()=>{g4();})();
function g14(){return ("Course 1 "+g6());}
async function load(){const m=await import('./action-52c3e609210e3f480886dd38e70cef0b97f050df4b0a7e53b6232dc7bf93e2b9.js');return ()=>m.run(g0,g1)}
const play=document.querySelector('button'),stop=document.querySelector('#cancel'),out=document.querySelector('output');
let active;
function reset(){active=null;play.disabled=false;stop.disabled=true}
function cancel(){if(active){const old=active;reset();old.abort()}}
stop.onclick=cancel;
addEventListener('pagehide',cancel);
out.textContent=g14();
play.onclick=async()=>{
 if(active)return;
 const ticket=active=new AbortController();
 play.disabled=true;stop.disabled=false;
 try{
  const task=await load(ticket.signal);
  const value=task();if(ticket===active)out.textContent=value;
 }catch(e){if(ticket===active)out.textContent='Unable to load. Retry Play.'}
 finally{if(ticket===active)reset()}
};
reset();
