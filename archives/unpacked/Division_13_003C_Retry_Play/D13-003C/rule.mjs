// Model precisely one URL/integrity pair. No browser support assumed.
import {createHash} from 'node:crypto'
let policy
export function initialize(data){policy=data}
export async function load(url,c,next){
 const result=await next(url,c)
 if(url===policy.target&&policy.sri!=='sha256-'+createHash('sha256').update(result.source).digest('base64'))throw Error('action integrity')
 return result
}
