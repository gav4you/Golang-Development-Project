// Local browser lab only. Fixed fixture responses. No caches or writes.
self.addEventListener('activate',e=>e.waitUntil(clients.claim()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin || !/^\/(repo\/)?course-[a-f0-9]{64}\.js$/.test(url.pathname))return
 e.respondWith((async()=>{
  const r=await fetch('/fixture.js',{cache:'no-store'})
  if(!r.ok)throw Error('fixture')
  // Use the intercepted request URL for relative links, including /repo/.
  return new Response(await r.arrayBuffer(),{headers:{'Content-Type':'text/javascript'}})
 })())
})
