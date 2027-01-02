// Classic-script prototype for a generated adapter. Install beside the Go wrapper.
const ForXBytes=(()=>{
 const U8=Uint8Array, ta=Object.getPrototypeOf(U8.prototype);
 const get=(p,k)=>Object.getOwnPropertyDescriptor(p,k)?.get;
 const brand=get(ta,Symbol.toStringTag), backing=get(ta,'buffer'), length=get(ta,'byteLength');
 const size=get(ArrayBuffer.prototype,'byteLength'), variable=get(ArrayBuffer.prototype,'resizable');
 function snapshot(value,n){
  if(!Number.isSafeInteger(n)||n<0||n>16777216)throw new RangeError('byte budget');
  if(brand.call(value)!=='Uint8Array')throw new TypeError('expected Uint8Array');
  const buf=backing.call(value);
  size.call(buf); // requires an unshared ArrayBuffer
  if(variable?.call(buf))throw new TypeError('resizable');
  if(length.call(value)!==n)throw new RangeError('unexpected extent');
  return new U8(value); // local intrinsic, also rejects detached buffers of apparent length zero
 }
 function bind(receive,n){
  return value=>receive(snapshot(value,n))
 }
 function send(port,value,n){
  const copy=snapshot(value,n);
  port.postMessage(copy,[copy.buffer])
 }
 return Object.freeze({snapshot,bind,send})
})();
