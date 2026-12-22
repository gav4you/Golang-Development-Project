// For a contiguous array of uncompressed records starting at buffer offset 0.
// No packet headers. Caller supplies available data capacity after reserving any metadata.
function gcd(a,b){while(b)[a,b]=[b,a%b];return a}
function lcm(a,b){
 const result=(a/gcd(a,b))*b;
 if(!Number.isSafeInteger(result))throw RangeError('alignment');
 return result;
}
export function ranges(bytes,stride,cap,page,binding){
 if(![bytes,stride,cap,page,binding].every(n=>Number.isSafeInteger(n)&&n>0)||
    bytes%stride||stride%4||cap<stride)throw RangeError('layout');
 const quantum=[stride,page,binding].reduce(lcm,4);
 const step=Math.floor(cap/quantum)*quantum;
 if(step===0&&bytes>cap)throw RangeError('reassemble');
 const result=[];
 for(let offset=0;offset<bytes;){
  const left=bytes-offset;
  const size=left<=cap?left:step;
  result.push({offset,size});
  offset+=size;
 }
 return result;
}
