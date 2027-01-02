const fs=require('node:fs'),out=process.argv[2]
globalThis.WebAssembly=undefined
const checkBridge=Function(fs.readFileSync('bridge.js','utf8')+fs.readFileSync('check.js','utf8')+';return check')()
const rows={}
for(const k of ['edge','grid'])rows[k]=checkBridge(fs.readFileSync(out+'/'+k),k==='grid',(key,buf)=>fs.writeFileSync(out+'/'+key,buf))
console.log(JSON.stringify({node:process.version,v8:process.versions.v8,rows},null,2))
