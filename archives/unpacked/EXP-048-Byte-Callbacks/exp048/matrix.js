function run(){
 const rows=[];
 for(const where of ['local','foreign'])for(const [id,n] of Object.entries({
  stream:3208,whole:3208,part:2,empty:0,raw:4,wide:2,data:2,clamped:2,list:2,
  fake:2,proxy:2,resizable:2,detached:0,nil:0
 }))for(const mode of ['typed','any','guard']){
  const v=(where==='local'?createInput:other)(id);
  if(id==='resizable'&&!v.buffer.resizable)throw Error('no resizable support');
  const row={where,id,mode,localBrand:v instanceof Uint8Array};
  rows.push(row);
  let entered=false;
  try{
   const fn=mode==='guard'?ForXBytes.bind(x=>{entered=true;return lab.any(x)},n):lab[mode];
   const {info,result}=fn(v);row.info=info;
   if(result!==null){
    row.length=result.length;row.preview=Array.from(result.subarray(0,4));
    row.extent=result.buffer.byteLength;
    if(['part','empty','stream','whole'].includes(id)){
     row.same=result.buffer===v.buffer;
     row.from=v.buffer.byteLength;
     row.equal=result.length===v.length&&result.every((x,i)=>x===v[i]);
     if(n){
      const before=v[0];result[0]^=255;row.visible=v[0]!==before;
     }
    }
   }
  }catch(e){row.error=e.name}
  if(mode==='guard')row.entered=entered;
 }
 const outgoing=[];
 for(const kind of ['ordinary','limited','copied','spare']){
  const {parent,view,cap,len,at}=lab.make(kind);
  const snap=ForXBytes.snapshot(view,len);
  view[0]=77;
  outgoing.push({kind,len,cap,offset:view.byteOffset,backing:view.buffer.byteLength,
   original:parent[at],snapshot:snap[0],snapshotExtent:snap.buffer.byteLength})
 }
 const refused=[];
 for(const n of [-1,0,1,3,16777217,NaN,1.5]){
  try{ForXBytes.snapshot(createInput('part'),n)}catch(e){refused.push(e.name)}
 }
 return {rows,outgoing,refused}
}
JSON.stringify(run())
