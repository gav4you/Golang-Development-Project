// Test only. Receives local, trusted traffic on a dedicated channel.
function observe(v){
 const {result:dynamic,info}=lab.any(v);
 const {result:typed}=lab.typed(v);
 const bytes=new Uint8Array(v.buffer);
 function same(x){return x.length===v.length&&x.every((b,i)=>b===v[i])}
 return {len:v.length,offset:v.byteOffset,extent:bytes.length,
  before:bytes[v.byteOffset-1]??null,after:bytes[v.byteOffset+v.length]??null,
  matches:!!(same(dynamic)&&same(typed)),cap:info.cap,alias:dynamic.buffer===v.buffer,
  typedAlias:typed.buffer===v.buffer,typedBacking:typed.buffer.byteLength,
  payload:Array.from(v)}
}
