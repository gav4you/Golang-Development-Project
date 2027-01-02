import {inspect} from './inspect.mjs'
import {readFileSync as read,readdirSync} from 'node:fs'
globalThis.WebAssembly=undefined
const root=process.argv[2],report={}
for(const d of readdirSync(root).sort()){
 const base=root+'/'+d+'/'
 const init=read(base+'init.mp4')
 report[d]=[0,1,2].map(i=>inspect(init,read(base+'v'+i+'.m4s')))
}
console.log(JSON.stringify(report,null,1))
