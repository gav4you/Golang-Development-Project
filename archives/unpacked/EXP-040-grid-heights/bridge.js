// ABI prototype. Caller supplies canonical little-endian binary32 height data.
function pack(y,mode){
 if(!(y instanceof Float32Array)||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw TypeError('expected little endian f32')
 if(mode==='f32')return y.slice()
 if(mode!=='half'&&mode!=='fixed')throw TypeError('layout')
 const out=mode==='half'?new Float16Array(y.length+(y.length%2)):new Int16Array(y.length+(y.length%2))
 for(let i=0;i<y.length;i++){
  const x=y[i]
  if(!Number.isFinite(x))throw RangeError('nonfinite')
  if(mode==='half'){
   if(Math.abs(x)>=65520)throw RangeError('half overflow')
   out[i]=x
  }else{
   const t=x*524288,b=Math.floor(t),r=t-b
   const q=b+Number(r>0.5||(r===0.5&&(b&1)!==0))
   if(q< -32768||q>32767)throw RangeError('fixed overflow')
   out[i]=q
  }
 }
 return out
}

// Each vertex has a single owner. Block references follow the padded pair stream.
// Quantize in global coordinates first, then subtract in exact integer units.
function tile(y,b){
 if(!(y instanceof Float32Array)||y.length!==1050625||![16,32,64].includes(b))throw TypeError('grid layout')
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('endian')
 const w=1025,n=Math.ceil(w/b),pairs=Math.ceil(y.length/2)
 const words=new Uint32Array(pairs+n*n),offsets=new Int16Array(words.buffer,0,y.length)
 const anchors=new Int32Array(words.buffer,4*pairs),q=new Int32Array(b*b)
 for(let z=0;z<w;z+=b)for(let x=0;x<w;x+=b){
  let min=Infinity,max=-Infinity,k=0
  for(let j=z;j<Math.min(w,z+b);j++)for(let i=x;i<Math.min(w,x+b);i++){
   const t=y[j*w+i]*1048576
   if(!Number.isFinite(t)||Math.abs(t)>16777216)throw RangeError('not exactly decodable')
   const lo=Math.floor(t),r=t-lo
   const v=lo+Number(r>0.5||(r===0.5&&(lo&1)!==0))
   q[k++]=v;min=Math.min(min,v);max=Math.max(max,v)
  }
  if(max-min>65535)throw RangeError('block span')
  const anchor=Math.ceil((min+max)/2)
  anchors[z/b*n+x/b]=anchor;k=0
  for(let j=z;j<Math.min(w,z+b);j++)for(let i=x;i<Math.min(w,x+b);i++)offsets[j*w+i]=q[k++]-anchor
 }
 return words
}
