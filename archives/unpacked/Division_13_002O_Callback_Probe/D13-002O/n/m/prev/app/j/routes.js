// This adapter is restricted to the pinned 100-lesson fixture.
// The caller supplies an independent snapshot digest from the selected action.
let latest, committedPlays=0;
export function playCount(){return committedPlays}
export function cancelNavigation(){const old=latest;latest=null;old?.abort()}
export async function visit(course,pin){
 if(!Number.isInteger(course)||course<1||course>10000||typeof pin!=='string'||!/^[0-9a-f]{64}$/.test(pin))throw TypeError('action');
 const url=new URL('course/'+course+'/',import.meta.url);
 const prior=latest, ticket=new AbortController();
 latest=ticket;
 prior?.abort();
 try{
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
