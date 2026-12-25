let g3="";
function g1(){g3+="|registered";return "ok";}
function g2(){return g3;}
function g0(){g3+="|play";}
g3="base";
(()=>{g3+="|shared";})();
function g7(){return ("Course 1 "+g2());}
export {g0,g1,g2,g3};
const btn=document.querySelector('button'), statusLine=document.querySelector('output');
statusLine.textContent=g7();btn.onclick=async()=>{btn.disabled=true;try{statusLine.textContent=(await import('./action.js')).g8()}finally{btn.disabled=false}};btn.disabled=false;
