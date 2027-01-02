const {course,revision,cues:hash}=document.querySelector('meta[data-course]').dataset;
if(!/^[1-9][0-9]{0,4}$/.test(course)||Number(course)>10000||
 !/^[12]$/.test(revision)||!/^[a-f0-9]{64}$/.test(hash)||
 new URL('course/'+course+'/',import.meta.url).pathname!==location.pathname)throw Error('wrong course');
let cues;
async function load(signal){
 if(!cues){
  const integrity='sha256-'+btoa(String.fromCharCode(...hash.match(/../g).map(x=>parseInt(x,16))));
  const r=await fetch(new URL('./cues-'+hash+'.bin',import.meta.url),{integrity,redirect:'error',signal,cache:'no-store'});
  if(r.status!==200)throw Error();
  const b=new Uint8Array(await r.arrayBuffer());
  const h=new DataView(b.buffer);
  if(b.length!==3208||h.getUint32(0)!==Number(course)||h.getUint32(4)!==Number(revision))throw Error('wrong payload');
  let s='';
  for(let i=0;i<100;i++){
   s+=' ['+String(i*10).padStart(3,'0')+':';
   for(const v of b.subarray(8+i*32,8+i*32+32))s+=v.toString(16).padStart(2,'0');
   s+=']';
  }
  if(signal.aborted)throw Error();
  cues=s;
 }
 return ()=>{CountPlay();return 'Ready '+Dispatch()+cues}
}
