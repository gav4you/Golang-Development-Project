// Input must still be an exact, typed BigInt. Requires no Node APIs.
function toFloat32(x,unsigned){
 if(typeof x!=='bigint'||typeof unsigned!=='boolean')throw TypeError('typed BigInt required');
 if(unsigned ? x<0n||x>0xffffffffffffffffn : x< -0x8000000000000000n||x>0x7fffffffffffffffn)throw RangeError('outside declared width');
 const a=x<0n?-x:x;
 if(a<=0x1fffffffffffffn)return Math.fround(Number(x));
 // Leave at most 53 bits. Record any discarded nonzero bit in bit 0.
 const odd=(a>>11n)|((a&2047n)!==0n?1n:0n);
 const f=Math.fround(Number(odd)*2048);
 return x<0n?-f:f;
}
