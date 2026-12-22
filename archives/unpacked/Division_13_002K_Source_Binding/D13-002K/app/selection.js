// Trusted public export only. The record is scoped to a course and this module.
const seen=new Map();
function validWindow(issued){
 const now=Date.now()/1000;
 return now>=issued && now<issued+300;
}
async function record(course,signal){
 const u=new URL('heads/'+course+'.txt',import.meta.url);
 const r=await fetch(u,{signal,cache:'no-store',redirect:'error'});
 if(r.status!==200||!r.body)throw Error('selection unavailable');
 const reader=r.body.getReader(),buf=new Uint8Array(112);
 let used=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   if(used+value.length>buf.length){await reader.cancel();throw Error('record too large')}
   buf.set(value,used);used+=value.length;
  }
 }finally{reader.releaseLock()}
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buf.subarray(0,used));
 const fields=/^([1-9][0-9]{0,4}) ([1-9][0-9]{0,14}) ([1-9][0-9]{9}) ([0-9a-f]{64})$/.exec(text);
 if(!fields||Number(fields[1])!==course)throw Error('bad record');
 return {generation:Number(fields[2]),issued:Number(fields[3]),pin:fields[4]};
}
export async function visit(course){
 if(!Number.isInteger(course)||course<1||course>10000)throw TypeError('course');
 const url=new URL('course/'+course+'/',import.meta.url);
 const prior=latest, ticket=new AbortController();
 latest=ticket;
 prior?.abort();
 try{
  const head=await record(course,ticket.signal);
  if(ticket!==latest)return 'obsolete';
  const {generation,issued,pin}=head;
  if(!validWindow(issued))return 'expired';
  const saved=seen.get(course);
  if(saved&&generation<saved.generation)return 'regression';
  if(saved&&generation===saved.generation&&(saved.pin!==pin||saved.issued!==issued))return 'conflict';
  seen.set(course,head);
