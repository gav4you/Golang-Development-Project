import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'
import {screen} from './screen.mjs'
globalThis.WebAssembly=undefined
const held=['bare','ninety','one','signed','three','zero']
for(const root of ['seed','extra'])for(const name of readdirSync(root).sort()){
 const base=root+'/'+name+'/',init=read(base+'init.mp4')
 const parts=[0,1,2].map(n=>read(base+'v'+n+'.m4s'))
 const ts=['fixed90','ninety'].includes(name)?90000:30000
 const run=(p,i=init)=>screen(i,p,ts,ts/30000*1001)
 const result=run(parts)
 assert.equal(result,held.includes(name)?'withhold across readers':['low2','high2'].includes(name)?'origin differs from zero':'candidate for player test')
 assert.equal(run(parts.slice(1)),'unsupported')
 assert.equal(run(parts,init.subarray(0,10)),'unsupported')
 if(result==='candidate for player test')assert.equal(run([parts[0],parts[0],parts[2]]),'timeline mismatch')
 console.log(name,result)
}
