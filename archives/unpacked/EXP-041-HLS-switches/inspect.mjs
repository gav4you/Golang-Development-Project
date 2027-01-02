// Trusted test inputs only. Single track, fixed-duration sample, one run.
// Integer ticks throughout. No WebAssembly, npm or Node APIs in the probe.
export function inspect(init,segment){
 function need(x){if(!x)throw Error('unsupported fixture layout')}
 function box(u,path,optional=false){
  for(const key of path.split('/')){
   const v=new DataView(u.buffer,u.byteOffset,u.byteLength)
   let match=null
   for(let i=0;i<u.length;){
    let n=v.getUint32(i)
    need(n>=8 && i+n<=u.length)
    if(String.fromCharCode(...u.subarray(i+4,i+8))===key){
     need(!match);match=u.subarray(i+8,i+n)
    }
    i+=n
   }
   if(!match&&optional)return null
   need(match);u=match
  }
  return new DataView(u.buffer,u.byteOffset,u.byteLength)
 }
 const movie=box(init,'moov/mvhd'), media=box(init,'moov/trak/mdia/mdhd')
 need(!movie.getUint8(0)&&!media.getUint8(0))
 const ms=movie.getUint32(12),ts=media.getUint32(12)
 need(ms&&ts)
 const ed=box(init,'moov/trak/edts/elst',true)
 const edits=[]
 let shift=0
 if(ed){
  const count=ed.getUint32(4)
  need(ed.getUint32(0)===0&&(count===1||count===2)&&ed.byteLength===8+12*count)
  for(let i=0;i<count;i++){
   const j=8+12*i,len=ed.getUint32(j),start=ed.getInt32(j+4)
   need(ed.getUint32(j+8)===65536)
   edits.push([len,start])
   if(i+1===count){need(start>=0&&len===0);shift-=start}
   else{need(start===-1&&Number.isSafeInteger(len*ts)&&(len*ts)%ms===0);shift+=len*ts/ms}
  }
 }
 const header=box(segment,'moof/traf/tfhd'),base=box(segment,'moof/traf/tfdt'),run=box(segment,'moof/traf/trun')
 need(header.getUint32(0)===0x20038 && base.getUint32(0)===0x1000000)
 const duration=header.getUint32(8),dts=base.getBigUint64(4),n=run.getUint32(4)
 const flags=run.getUint32(0)&0xffffff,version=run.getUint8(0)
 need(n===30&&duration>0&&[0x205,0xa05].includes(flags)&&version<=1)
 const comp=flags===0xa05,pts=[],offsets=[]
 need(run.byteLength===16+n*(comp?8:4))
 for(let i=0;i<n;i++){
  let off=comp?(version?run.getInt32(20+8*i):run.getUint32(20+8*i)):0
  offsets.push(off)
  pts.push(dts+BigInt(i*duration+off+shift))
 }
 pts.sort((a,b)=>a<b?-1:a>b?1:0)
 return {ms,ts,edits,duration,base:String(dts),shift,version,offsets,pts:pts.map(String)}
}
