import {readFileSync as read,readdirSync} from 'node:fs'
import {inspect} from './inspect.mjs'
globalThis.WebAssembly=undefined
const res={}
for(const root of ['seed','extra'])for(const d of readdirSync(root).sort()){
 const base=root+'/'+d+'/'
 res[d]=[0,1,2].map(i=>inspect(read(base+'init.mp4'),read(base+'v'+i+'.m4s')))
}
console.log(JSON.stringify(res,null,1))
