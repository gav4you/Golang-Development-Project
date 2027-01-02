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
let cues;
async function load(signal){
 if(cues===undefined){
  const r=await fetch(new URL('./cues-087eac0e45233b588f2f7ce3ef939a95ea8c02200ef3b8134ce38e15d82ac671.txt',import.meta.url),{signal,integrity:'sha256-CH6sDkUjO1iPL3zj75OaleqMAiAO87gTTOOOFdgqxnE=',redirect:'error',credentials:'omit'});
  if(!r.ok)throw Error('cue response');
  const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await r.arrayBuffer());
  signal.throwIfAborted();
  cues=s;
 }
 return ()=>{g0();return "Ready "+g1()+cues};
}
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
  if(ticket===active)out.textContent=task();
 }catch(e){if(ticket===active)out.textContent='Unable to load. Retry Play.'}
 finally{if(ticket===active)reset()}
};
reset();
