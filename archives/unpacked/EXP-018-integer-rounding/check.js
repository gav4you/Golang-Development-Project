function check(inputs){
 const f=new DataView(new ArrayBuffer(4));
 function bits(n){f.setFloat32(0,n,true);return f.getUint32(0,true)}
 const rows=inputs.map(s=>{
  const x=BigInt(s),a=x<0n?-x:x;
  const trunc=a<9007199254740992n?a:((a>>11n)<<11n);
  const direct=toFloat32(x,x>0x7fffffffffffffffn);
  if(x>=0n&&x<=0x7fffffffffffffffn&&direct!==toFloat32(x,true))throw Error('signedness');
  return [bits(Math.fround(Number(x))),bits(Math.fround(Number(x<0n?-trunc:trunc))),bits(direct)];
 });
 const invalid=[[0,false],[1n,null],[-1n,true],[1n<<64n,true],[1n<<63n,false],[-(1n<<63n)-1n,false]];
 for(const args of invalid){
  let rejected=false;
  try{toFloat32(...args)}catch(e){rejected=(e instanceof TypeError||e instanceof RangeError)}
  if(!rejected)throw Error('missing type guard');
 }
 return JSON.stringify({rows,invalidRejected:invalid.length});
}
