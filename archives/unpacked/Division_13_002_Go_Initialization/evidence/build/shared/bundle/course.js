let g3="";
function g1(){g3+="|registered";return "ok";}
function g2(){return g3;}
function g0(){g3+="|play";}
g3="base";
(()=>{g3+="|shared";})();
function g4(){g0();return ("Ready "+g2());}
function g5(){return ("Course 1 "+g2());}
function g6(){return g4();}
(()=>{g4();})();
const btn=document.querySelector('button'), statusLine=document.querySelector('output');
statusLine.textContent=g5();btn.onclick=async()=>{btn.disabled=true;try{statusLine.textContent=g6()}finally{btn.disabled=false}};btn.disabled=false;
