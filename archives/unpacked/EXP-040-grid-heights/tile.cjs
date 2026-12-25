const fs=require('node:fs'),out=process.argv[2]
globalThis.WebAssembly=undefined
const tile=Function(fs.readFileSync('bridge.js','utf8')+';return tile')()
const y=new Float32Array(Uint8Array.from(fs.readFileSync(out+'/f32')).buffer)
function reject(a,b,msg){
 try{tile(a,b);throw Error('unexpected acceptance')}
 catch(e){if(e.message!==msg)throw e;console.log('rejected',b,msg)}
}
for(const b of [16,32]){
 const words=tile(y,b)
 fs.writeFileSync(out+'/tile'+b,words)
 console.log(b,words.byteLength)
}
reject(y,64,'block span')
const changed=y.slice()
changed[0]=.0625;changed[1]=-.0625
reject(changed,32,'block span')
changed[0]=NaN;reject(changed,32,'not exactly decodable')
changed[0]=17;reject(changed,32,'not exactly decodable')
