const root=self.registration.scope;
const bucket='forx-d13-v1:'+root;
async function verified(r,id){
 if(!r||r.status!==200||r.redirected||!/^\s*(application|text)\/javascript\b/i.test(r.headers.get('content-type')||''))return false;
 const h=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer());
 return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')===id;
}
async function serve(req,id){
 let cache;
 try{
  cache=await caches.open(bucket);
  const prior=await cache.match(req);
  if(await verified(prior,id))return prior;
  if(prior)await cache.delete(req);
 }catch{}
 const r=await fetch(req);
 if(!await verified(r,id))return Response.error();
 if(cache&&!/no-store|private/i.test(r.headers.get('cache-control')||'')){
  try{
   await cache.put(req,r.clone());
   const keys=await cache.keys();
   for(const k of keys.slice(0,Math.max(0,keys.length-12)))await cache.delete(k);
  }catch{}
 }
 return r;
}
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||r.destination!=='script'||!r.url.startsWith(root))return;
 const key=r.url.slice(root.length);
 const m=/^(?:course|action)-([0-9a-f]{64})\.js$/.exec(key);
 if(m&&(!directory||directory.has(key)))e.respondWith(serve(r,m[1]));
});
