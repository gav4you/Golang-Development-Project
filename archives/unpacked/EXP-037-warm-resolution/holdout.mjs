import {createRequire} from 'node:module'
import {relative,resolve} from 'node:path'
const root=process.argv[2]
const req=createRequire(resolve(root,'B/app.cjs'))
const entry=req.resolve('./plugin.cjs')
const child=createRequire(entry).resolve('ms')
const value=req('./plugin.cjs').ms
console.log(JSON.stringify({child:relative(root,child),type:typeof value}))
