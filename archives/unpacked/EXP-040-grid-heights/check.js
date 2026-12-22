function check(bytes,grid,emit){
 if(typeof WebAssembly!=='undefined')throw Error('unexpected Wasm')
 const n=bytes.byteLength/14,read=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
 const src=new Float64Array(n),want=new Uint16Array(n),stage=new Uint16Array(n)
 for(let i=0;i<n;i++){
  src[i]=read.getFloat64(i*14,true);want[i]=read.getUint16(i*14+8,true);stage[i]=read.getUint16(i*14+10,true)
 }
 const f=new Float32Array(src)
 const err={},first={}
 function compare(label,out,target){
  let bad=0
  const a=new Uint16Array(out.buffer)
  for(let i=0;i<n;i++)if(a[i]!==target[i]){
   if(!bad)first[label]=[i,src[i],a[i],target[i]]
   bad++
  }
  err[label]=bad
 }
 const set=new Float16Array(n);set.set(src)
 compare('set64',set,want)
 compare('ctor64',new Float16Array(src),want)
 const scalar=new Float16Array(n),math=new Float16Array(n),dv=new DataView(new ArrayBuffer(n*2))
 for(let i=0;i<n;i++){
  scalar[i]=src[i];math[i]=Math.f16round(src[i]);dv.setFloat16(i*2,src[i],true)
 }
 compare('scalar64',scalar,want);compare('math64',math,want);compare('data64',dv,want)
 compare('ctor32',new Float16Array(f),stage)
 compare('wrongStage',new Float16Array(f),want)
 if(grid){
  const half=pack(f,'half'),fixed=pack(f,'fixed')
  compare('half',half,stage)
  err.fixed=0
  for(let i=0;i<n;i++)if(fixed[i]!==read.getInt16(14*i+12,true))err.fixed++
  if(emit){emit('half',half);emit('fixed',fixed);emit('f32',pack(f,'f32'))}
 }
 for(const [mode,x] of [['fixed',.0625],['fixed',NaN],['half',65520]]){
  try{pack(new Float32Array([x]),mode);throw Error('accepted')}catch(e){if(!(e instanceof RangeError))throw e}
 }
 return {n,err,first}
}
