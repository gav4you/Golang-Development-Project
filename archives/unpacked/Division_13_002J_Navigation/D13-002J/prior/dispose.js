leave=()=>{
 if(disposed)return;
 disposed=true;
 removeEventListener('pagehide',cancel);
 play.onclick=stop.onclick=null;
 cancel();
 play.disabled=stop.disabled=true;
 leave=undefined;
};
return leave;
}
mount();
