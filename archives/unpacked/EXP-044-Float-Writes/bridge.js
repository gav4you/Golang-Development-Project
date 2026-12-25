// Fixed, privately owned little-endian storage. Byte offsets, including unaligned.
// Direct means Go float32(x). Via means Go float32(float64(x)).
const lengthOf = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'byteLength').get;
const flexible = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'resizable')?.get;
function compact(buffer,src,dst,n,signed,mode) {
  const size = lengthOf.call(buffer);
  if (flexible?.call(buffer) || typeof signed !== 'boolean' ||
      (mode !== 'direct' && mode !== 'via')) throw TypeError('fixed buffer and typed operation required');
  if (!Number.isSafeInteger(src) || !Number.isSafeInteger(dst) || !Number.isSafeInteger(n) ||
      src<0 || dst<0 || n<0 || n>Math.floor((size-src)/8) || n>Math.floor((size-dst)/4))
    throw RangeError('span');
  const v=new DataView(buffer);
  function write(i) {
    const off=src+8*i;
    const lo=v.getUint32(off,true);
    const hi=signed?v.getInt32(off+4,true):v.getUint32(off+4,true);
    let x;
    if (mode==='via' || (hi>=-2097152 && hi<2097152)) {
      x=hi*4294967296+lo;
    } else {
      const mid=(lo>>>11) | ((lo&2047)!==0 ? 1 : 0);
      x=(hi*2097152+mid)*2048;
    }
    v.setFloat32(dst+4*i,x,true);
  }
  const p=Math.min(n-1,Math.max(0,Math.floor((dst-src)/4)));
  for(let i=p;i>=0;--i) write(i);
  for(let i=p+1;i<n;++i) write(i);
}
