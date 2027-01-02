// Same 32x32 block, change one height while remaining in range.
const fs=require('node:fs'),out=process.argv[2]
globalThis.WebAssembly=undefined
const tile=Function(fs.readFileSync('bridge.js','utf8')+';return tile')()
const y=new Float32Array(Uint8Array.from(fs.readFileSync(out+'/f32')).buffer)
const old=tile(y,32)
y[0]=-.005
const fresh=tile(y,32),start=525313
const stats={before:old[start]|0,after:fresh[start]|0}
for(const mode of ['patch','block']){
 const next=old.slice(),a=new Int16Array(next.buffer),b=new Int16Array(fresh.buffer)
 next[start]=fresh[start]
 a[0]=b[0]
 if(mode==='block')for(let z=0;z<32;z++)for(let x=0;x<32;x++)a[z*1025+x]=b[z*1025+x]
 let wrong=0,changed=0
 for(let i=0;i<y.length;i++){
  const k=start+Math.floor(i/1025/32)*33+Math.floor((i%1025)/32)
  if(a[i]+(next[k]|0)!==b[i]+(fresh[k]|0))wrong++
 }
 for(let i=0;i<old.length;i++)if(old[i]!==next[i])changed++
 stats[mode]={wrong,changedWords:changed}
}
if(stats.patch.wrong!==1023||stats.block.wrong!==0)throw Error(JSON.stringify(stats))
console.log(JSON.stringify(stats))
