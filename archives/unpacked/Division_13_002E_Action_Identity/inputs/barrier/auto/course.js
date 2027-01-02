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
(()=>{g4();})();
(()=>{g2();})();
function g14(){return ("Course 1 "+g6());}
export {g0,g1,g2,g3,g4,g5,g6,g7,g8,g9,g10,g11,g12};
const btn=document.querySelector('button'), statusLine=document.querySelector('output');
statusLine.textContent=g14();btn.onclick=async()=>{btn.disabled=true;try{statusLine.textContent=(await import('./action.js')).g15()}finally{btn.disabled=false}};btn.disabled=false;
