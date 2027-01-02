export function inspect(v){
  const store = new Uint8Array(v.buffer);
  let hash=2166136261;
  for (const b of v) hash=Math.imul(hash^b,16777619)>>>0;
  return {length:v.byteLength,offset:v.byteOffset,backing:store.length,hash,
    before:v.byteOffset ? store[v.byteOffset-1] : null,
    after:v.byteOffset+v.length<store.length ? store[v.byteOffset+v.length] : null};
}
