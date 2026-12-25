import {get} from 'node:http'
import {gunzipSync} from 'node:zlib'
// Test-only ESM transport. Only the reviewed fixture server paths on loopback.
const local=u=>/^http:\/\/127\.0\.0\.1:\d+\/(?:repo\/)?course-[0-9a-f]{64}\.js(\?visit=[1234])?$/.test(u)
export function resolve(x,c,next){
 if(local(x))return {url:x,format:'module',shortCircuit:true}
 if(local(c.parentURL)){
  const url=new URL(x,c.parentURL).href
  if(!local(url)||new URL(url).origin!==new URL(c.parentURL).origin)throw Error('unexpected import')
  return {url,format:'module',shortCircuit:true}
 }
 return next(x,c)
}
export async function load(url,c,next){
 if(!local(url))return next(url,c)
 const source=await new Promise((ok,fail)=>{
  get(url,{headers:{'accept-encoding':'gzip'}},r=>{
   const chunks=[]
   r.on('data',b=>chunks.push(b)).on('error',fail).on('end',()=>{
    if(r.statusCode!==200||r.headers['content-type']!=='text/javascript')return fail(Error('HTTP '+r.statusCode))
    try{ok(gunzipSync(Buffer.concat(chunks)).toString())}catch(e){fail(e)}
   })
  }).on('error',fail)
 })
 return {format:'module',source,shortCircuit:true}
}
