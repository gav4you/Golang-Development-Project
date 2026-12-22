// Runtime lab only. Replace the launch of main, after runtime initialization.
{
 const T=$sliceType($Uint8);
 function wrap(t) {
  let last;
  const go = x=>{
   if(x===T.nil) {last={type:'nil'};return T.nil}
   if(x?.constructor!==T){last={type:x?.constructor?.string??'other'};return T.nil}
   last={type:'bytes',len:x.$length,cap:x.$capacity};
   return x
  };
  const call=$externalize(go,$funcType([t],[T],false));
  return value=>{last=null;const result=call(value);return {info:last,result}}
 }
 globalThis.lab={typed:wrap(T),any:wrap($emptyInterface),
  make(kind,n=4096,start=6144,size=12607500){
   const src=$makeSlice(T,size),a=src.$array,end=start+n;
   a[0]=99;a[start-1]=171;a[end]=215;
   for(let i=0;i<n;i++)a[start+i]=i*13+41;
   let b=$subslice(src,start,end,kind==='limited'?end:undefined);
   if(kind==='copied')b=$appendSlice(T.nil,b);
   if(kind==='spare')b=$appendSlice($makeSlice(T,0,n+8),b);
   if(kind==='full')b=$subslice(b,0,n,n);
   return {parent:a,view:$externalize(b,T),cap:b.$capacity,len:b.$length,at:start}
  }};
}
