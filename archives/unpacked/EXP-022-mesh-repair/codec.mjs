// Endpoints and masks cover whole four-byte words, including partial edits.
const P=4096,M=128;
export class Tracker{
 constructor(capacity){
  this.free=Array.from({length:capacity},()=>new Uint8Array(M));
  this.pages=new Map();
 }
 mark(i){
  const k=i>>>12, a=i&~3, w=(i&4095)>>>2;
  let t=this.pages.get(k);
  if(!t){
   const bits=this.free.pop();
   if(bits)bits.fill(0);
   t={a,b:a+4,bits,n:0};
   this.pages.set(k,t);
  }
  if(a<t.a)t.a=a;
  if(a+4>t.b)t.b=a+4;
  if(t.bits){
   const j=w>>>3,b=1<<(w&7);
   if(!(t.bits[j]&b)){t.bits[j]|=b;t.n++}
  }
 }
 clear(k){
  const t=this.pages.get(k);
  if(t?.bits)this.free.push(t.bits);
  this.pages.delete(k);
 }
 reset(){for(const k of this.pages.keys())this.clear(k)}
 plan(strategy){
  let bytes=0,masked=0,overflow=0;
  const records=[];
  for(const [k,t] of this.pages){
   const {a,b,bits,n}=t;
   let gap=8,lo=0,hi=0;
   if(!bits)overflow++;
   if(bits&&strategy!=='one'){
    let last=a;
    for(let p=a;p<b;p+=4){
     const j=(p&4095)>>>2;
     if(bits[j>>>3]&(1<<(j&7))){
      if(p-last>gap){gap=p-last;lo=last;hi=p}
      last=p+4;
     }
    }
   }
   const cost=b-a+8-(gap-8);
   if(bits&&strategy==='adaptive'&&M+8+4*n<cost){
    records.push([k*P,0,bits]);masked++;bytes+=M+8+4*n;
   }else{
    if(lo)records.push([a,lo],[hi,b]);else records.push([a,b]);
    bytes+=cost;
   }
  }
  records.sort((u,v)=>u[0]-v[0]);
  return {records,bytes,masked,overflow};
 }
}
function each(bits,fn){
 for(let j=0;j<M;j++){
  let v=bits[j];
  while(v){
   const bit=31-Math.clz32(v&-v);
   fn(4*(j*8+bit));v&=v-1;
  }
 }
}
export function encode(plan,src,view){
 if(plan.bytes>view.length)throw Error('capacity');
 const d=new DataView(view.buffer,view.byteOffset,view.length);
 let j=0;
 for(const [a,b,bits] of plan.records){
  d.setUint32(j,a,true);d.setUint32(j+4,b,true);j+=8;
  if(b){view.set(src.subarray(a,b),j);j+=b-a}
  else{
   view.set(bits,j);j+=M;
   each(bits,k=>{view.set(src.subarray(a+k,a+k+4),j);j+=4});
  }
 }
 if(j!==plan.bytes)throw Error('cost');
 return j;
}
// Validate the complete packet before mutating the private replica.
export function decode(state,view,n,count){
 if(!Number.isSafeInteger(n)||n<1||n>view.length||!Number.isSafeInteger(count)||count<1||count>n/12)throw Error('header');
 const d=new DataView(view.buffer,view.byteOffset,view.length);
 for(const apply of [false,true]){
  let j=0,end=0;
  for(let i=0;i<count;i++){
   if(j+8>n)throw Error('short header');
   const a=d.getUint32(j,true),b=d.getUint32(j+4,true);j+=8;
   if(a<end||a%4||a>=state.length)throw Error('offset');
   if(b){
    if(b%4||b<=a||b>state.length||a>>>12!==(b-1)>>>12||j+b-a>n)throw Error('range');
    if(apply)state.set(view.subarray(j,j+b-a),a);
    j+=b-a;end=b;
   }else{
    if(a%P||j+M>n)throw Error('mask header');
    const bits=view.subarray(j,j+M);j+=M;
    const start=j;
    each(bits,k=>{
     if(a+k+4>state.length||j+4>n)throw Error('mask value');
     if(apply)state.set(view.subarray(j,j+4),a+k);
     j+=4;
    });
    if(j===start)throw Error('empty mask');
    end=a+P;
   }
  }
  if(j!==n)throw Error('trailing bytes');
 }
}
