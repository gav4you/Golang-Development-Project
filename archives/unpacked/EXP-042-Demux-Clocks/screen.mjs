// Preflight for the trusted EXP-042 one-track fixtures only. Never certifies playback.
import {inspect} from './inspect.mjs'
export function screen(init,parts,expectedRate,step){
 try{
  if(parts.length!==3 || ![30000,90000].includes(expectedRate) || step!==1001*(expectedRate/30000))return 'unsupported'
  const rows=parts.map(part=>inspect(init,part))
  if(rows.some(x=>x.ts!==expectedRate||x.duration!==step))return 'unsupported'
  if(rows.some(x=>x.offsets.some(t=>t<0)))return 'withhold across readers'
  const pts=rows.flatMap(x=>x.pts)
  if(pts[0]!=='0')return 'origin differs from zero'
  if(pts.some((v,i)=>BigInt(v)!==BigInt(i*step)))return 'timeline mismatch'
  return 'candidate for player test'
 }catch{return 'unsupported'}
}
