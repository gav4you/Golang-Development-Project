let g3="";
function g1(){g3+="|registered";return "ok";}
function g2(){return g3;}
function g0(){g3+="|play";}
g3="base";
(()=>{g3+="|shared";})();
function g5(){return ("Course 1 "+g2());}
(()=>{g4();})();
export {g0,g1,g2,g3};
const btn=document.querySelector('button'), statusLine=document.querySelector('output');
statusLine.textContent=g5();btn.onclick=async()=>{btn.disabled=true;try{statusLine.textContent=(await import('./action.js')).g6()}finally{btn.disabled=false}};btn.disabled=false;
