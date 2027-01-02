// example.org/div13/registry.ts
function fallback2() {
  state = state + "|F";
  return state;
}
function Dispatch() {
  return (handler ?? nilFunc)();
}
function InstallM() {
  state = state + "|setM";
  handler = middle;
}
function InstallZ() {
  state = state + "|setZ";
  handler = zeta;
}
function InstallP() {
  state = state + "|setP";
  handler = player;
}
function middle() {
  state = state + "|M";
  return state;
}
function zeta() {
  state = state + "|Z";
  return state;
}
function player() {
  state = state + "|P";
  return state;
}
function $init1() {
  state = state + "|shared";
}
function Trace() {
  return state;
}
function CountPlay() {
  state = state + "|play";
}
var state = /* @__PURE__ */ (() => "base")();
var handler = /* @__PURE__ */ (() => fallback2)();
$init1();

// example.org/div13/middle.ts
function $init12() {
  InstallM();
}
$init12();

// example.org/div13/player.ts
function $init13() {
  InstallP();
}
$init13();

// example.org/div13/zeta.ts
function $init14() {
  InstallZ();
}
$init14();

// example.org/div13/course.ts
function Open(n) {
  return "Course "+n+" " + Trace();
}

// Only the trace string belongs to the visit in this pinned fixture.
const initialTrace=Trace();
let leave;
export function unmount(){leave?.()}
export function mount(){
 unmount();
 state=initialTrace;
 let disposed=false;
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
 return ()=>{CountPlay();committedPlays++;return 'Ready '+Dispatch()+cues}
}
const play=document.querySelector('button'),stop=document.querySelector('#cancel'),out=document.querySelector('output');
let active;
function reset(){active=null;play.disabled=false;stop.disabled=true}
function cancel(){if(active){const old=active;reset();old.abort()}}
stop.onclick=cancel;
addEventListener('pagehide',cancel);
out.textContent=Open(course);
play.onclick=async()=>{
 if(disposed||active)return;
 const ticket=active=new AbortController();
 play.disabled=true;stop.disabled=false;
 try{
  const task=await load(ticket.signal);
  if(ticket===active)out.textContent=task();
 }catch(e){if(ticket===active)out.textContent='Unable to load. Retry Play.'}
 finally{if(ticket===active)reset()}
};
reset();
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
// This adapter is restricted to the pinned 100-lesson fixture.
// The caller supplies an independent snapshot digest from the selected action.
let latest, committedPlays=0;
export function playCount(){return committedPlays}
export function cancelNavigation(){const old=latest;latest=null;old?.abort()}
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
  const reply=await fetch(url,{signal:ticket.signal,cache:'no-store',redirect:'error'});
  if(reply.status!==200||reply.headers.get('content-type')?.split(';')[0]!=='text/html')return 'response';
  const bytes=await reply.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const meta=source.match(/<meta data-course="([1-9][0-9]*)" data-revision="([12])" data-cues="([0-9a-f]{64})">/);
  const script=source.match(/<script type=module src="(\.\.\/\.\.\/course-[0-9a-f]{64}\.js)"><\/script>/);
  if(ticket!==latest)return 'obsolete';
  if(sha!==pin)return 'mismatch';
  if(!meta||Number(meta[1])!==course||!script||new URL(script[1],url).href!==import.meta.url)return 'reload';
  const lessons=[...source.matchAll(/<li>([^<]+)<\/li>/g)];
  const nodes=document.querySelectorAll('ol li');
  if(lessons.length!==100||nodes.length!==100||!lessons.every((x,i)=>x[1]==='Lesson '+(i+1)+' in course '+course))return 'reload';
  // No suspension between validation and synchronous commit in this fixture.
  if(!validWindow(issued))return 'expired';
  history.pushState(null,'',url);
  unmount();
  Object.assign(document.querySelector('meta[data-course]').dataset,{course:meta[1],revision:meta[2],cues:meta[3]});
  document.querySelector('h1').textContent=document.title='Course '+course;
  lessons.forEach((x,i)=>nodes[i].textContent=x[1]);
  mount();
  return 'committed';
 }catch(e){if(ticket!==latest)return 'obsolete';throw e}
 finally{if(latest===ticket)latest=null}
}
