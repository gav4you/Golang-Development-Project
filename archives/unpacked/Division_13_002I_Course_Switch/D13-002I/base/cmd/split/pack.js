let cues;
async function load(signal){
 if(!cues){
  const r=await fetch(new URL('./@BIN@',import.meta.url),{integrity:'sha256-@HASH@',redirect:'error',signal,cache:'no-store'});
  if(r.status!==200)throw Error();
  const b=new Uint8Array(await r.arrayBuffer());
  if(b.length!==3200)throw Error();
  let s='';
  for(let i=0;i<100;i++){
   s+=' ['+String(i*10).padStart(3,'0')+':';
   for(const v of b.subarray(i*32,i*32+32))s+=v.toString(16).padStart(2,'0');
   s+=']';
  }
  if(signal.aborted)throw Error();
  cues=s;
 }
 return ()=>{CountPlay();return 'Ready '+Dispatch()+cues}
}
