let g3="";
function g1(){g3+="|registered";return "ok";}
function g2(){return g3;}
function g0(){g3+="|play";}
g3="base";
(()=>{g3+="|shared";})();
let g5="";
let g6="";
function g4(){g0();return ((g5+" Ready ")+g2());}
g6=g1();
g5=(g6+"!");
function g7(){return ("Course 1 "+g2());}
function g8(){return g4();}
const btn=document.querySelector('button'), statusLine=document.querySelector('output');
statusLine.textContent=g7();btn.onclick=async()=>{btn.disabled=true;try{statusLine.textContent=g8()}finally{btn.disabled=false}};btn.disabled=false;
