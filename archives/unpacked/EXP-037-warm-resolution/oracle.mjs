import {createRequire} from 'node:module'
import {readFileSync as read} from 'node:fs'
import {relative,resolve} from 'node:path'
import {runInNewContext} from 'node:vm'
const [root]=process.argv.slice(2)
const paths=[]
const probe=runInNewContext(read('probe.js','utf8'))
Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false})
const modules=['A','B','C'].map(c=>{
 const load=createRequire(resolve(root,c,'app.cjs'))
 const entry=load.resolve('./plugin.cjs')
 const child=createRequire(entry).resolve('ms')
 paths.push([entry,child].map(p=>relative(root,p)))
 return load('./plugin.cjs')
})
console.log(JSON.stringify({paths,result:probe(...modules)}))
