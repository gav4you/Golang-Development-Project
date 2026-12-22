import {isolated} from './isolate.mjs'
import {lab} from './controls.mjs'
import {client} from './verified.mjs'
const button=document.querySelector('button'),out=document.querySelector('pre')
async function trial(mode,extra,gzip){
 const a=mode==='isolated'?isolated():mode==='bounded'?client({maxActive:4}):lab(mode,{maxActive:4})
 const big=mode==='isolated'?a.json:a.read,small=mode==='isolated'?a.cues:a.read
 const meta=await (await fetch('/meta')).json()
 const job=async(fn,url,d)=>{
  const t=performance.now()
  try{
   const v=await fn(url,d)
   return {outcome:'ok',length:v.length,ms:performance.now()-t}
  }catch(e){return {outcome:e.name,detail:e.message,ms:performance.now()-t}}
 }
 const calls=Array.from({length:4},(_,i)=>job(big,'/held/'+(+extra)+'/'+(+gzip)+'/'+i,{type:'json',bytes:262144,hash:meta.json,timeout:6500}))
 const cue=await job(small,'/cue',{hash:meta.cue,type:'cue',bytes:3208,course:1,revision:1,timeout:500})
 const before=a.stats(),others=await Promise.all(calls)
 return {mode,extra,gzip,cue,before,others,after:a.stats()}
}
button.onclick=async()=>{
 button.disabled=true
 const report={agent:navigator.userAgent,rows:[]}
 try{
  for(const gzip of [false,true])for(const extra of [true,false])for(const mode of ['sri','prefix','bounded','isolated']){
   report.rows.push(await trial(mode,extra,gzip))
   out.textContent=JSON.stringify(report,null,2)
  }
 }catch(e){out.textContent+=String(e)}finally{button.disabled=false}
}
