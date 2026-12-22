globalThis.inspectSlice = (label, v, length, capacity) => {
 if (!(v instanceof Uint8Array) || v.length !== length || v[0]!==41) throw Error('unexpected slice mapping');
 const clone=structuredClone(v);
 const store=new Uint8Array(clone.buffer);
 console.log(JSON.stringify({label,length,capacity,offset:v.byteOffset,backing:v.buffer.byteLength,
   cloneBacking:store.byteLength,before:store[clone.byteOffset-1]??null,after:store[clone.byteOffset+clone.length]??null}));
 v[0]=77;
};
