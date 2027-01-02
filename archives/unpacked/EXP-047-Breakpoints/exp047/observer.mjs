import {parentPort as port} from 'node:worker_threads'
import {choose,enumerate} from './windows.mjs'
import {Session} from 'node:inspector/promises'
port.ref()
const s=new Session()
s.connectToMainThread()
const send=(op,args)=>s.post('Debugger.'+op,args)
let scriptId,records,ids,pauses,stateMode
const xy=p=>[p.lineNumber,p.columnNumber]
const loc=([lineNumber,columnNumber])=>({lineNumber,columnNumber,scriptId})
const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]
s.on('Debugger.scriptParsed',({params:p})=>{
 if(p.url.startsWith('file:///lab47/')){
  scriptId=p.scriptId
  port.postMessage({event:'parsed',url:p.url})
 }
})
s.on('Debugger.paused',async({params:p})=>{
 const top=p.callFrames[0]
 const hit={at:xy(top.location),fn:top.functionName,ids:p.hitBreakpoints.map(id=>ids.get(id))}
 try{
  if(stateMode&&top.functionName){
   for(const name of ['state','handler.name']){
    const r=await send('evaluateOnCallFrame',{callFrameId:top.callFrameId,expression:name,throwOnSideEffect:true,returnByValue:true,silent:true})
    if(r.exceptionDetails)throw Error(r.exceptionDetails.text)
    hit[name]=r.result.value
   }
  }
  pauses.push(hit)
 }catch(e){hit.failure=String(e);pauses.push(hit)}
 finally{await send('resume')}
})
port.on('message',async m=>{
 try{
  if(m.cmd==='exit'){s.disconnect();port.close();return}
  if(m.cmd==='done'){
   for(const breakpointId of ids.keys())await send('removeBreakpoint',{breakpointId})
   port.postMessage({event:'results',records,pauses})
   return
  }
  pauses=[];ids=new Map();records=[];stateMode=m.state
  const read=async(a,b)=>(await send('getPossibleBreakpoints',{start:loc(a),end:loc(b)})).locations
  const all=await read([0,0],m.end)
  if(m.policy==='range'||m.policy==='scan'){
   const {pages,points}=await enumerate(read,m.lengths)
   // Independent query partition by a fixed character budget, even on one line.
   const windows=[]
   let begin=[0,0],width=0
   for(let y=0;y<m.lengths.length;y++){
    const len=m.lengths[y]
    for(let c=0;c<len;c++){
     if(width>=480){windows.push([begin,[y,c]]);begin=[y,c];width=0}
     width++
    }
    width++
   }
   if(cmp(begin,m.end)<0)windows.push([begin,m.end])
   const parts=[]
   for(const [a,b]of windows)parts.push(...await read(a,b))
   const key=x=>[...xy(x),x.type||'statement']
   const simple=points.map(key)
   const linear=parts.map(key)
   const {createHash}=await import('node:crypto')
   const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
   const nextLine=all.length?xy(all.at(-1))[0]+1:0
   const naive=nextLine<m.lengths.length?await read([nextLine,0],m.end):[]
   records.push({index:true,initial:all.length,pages,enumerated:points.length,windows:windows.length,independent:parts.length,sha:hash(simple),check:hash(linear),lostOnFirstLineJump:points.filter((p,i)=>i>=all.length&&p.lineNumber<nextLine).length,nextLineResults:naive.length,matchingTargets:m.probes.filter(p=>points.some(x=>cmp(xy(x),p.lo)>=0&&cmp(xy(x),p.hi)<0)).length})
  }
  const installed=new Map()
  for(const p of m.probes){
   const broad=all.filter(x=>cmp(xy(x),p.lo)>=0&&cmp(xy(x),p.hi)<0)
   const points=['range','scan'].includes(m.policy)?(await send('getPossibleBreakpoints',{start:loc(p.lo),end:loc(p.hi),restrictToFunction:true})).locations:broad
   const requested=m.policy==='line'?[p.rhs[0],0]:m.policy==='token'?p.rhs:m.policy==='first'?p.lo:choose(p.lo,p.hi,points)
   const rec={...p,broad:broad.length,all:all.length,last:all.length?xy(all.at(-1)):null,points:points.map(x=>[...xy(x),x.type||'statement']),requested}
   records.push(rec)
   if(!requested)continue
   const key=requested.join(',')
   if(installed.has(key)){rec.duplicate=installed.get(key);continue}
   try{
    const r=await send('setBreakpoint',{location:loc(requested)})
    rec.actual=xy(r.actualLocation)
    if((m.policy==="range"||m.policy==="scan")&&cmp(rec.actual,requested)!==0){
     await send('removeBreakpoint',{breakpointId:r.breakpointId});rec.rejected=true;continue
    }
    installed.set(key,p.id);ids.set(r.breakpointId,p.id)
   }catch(e){rec.error=e.message.replace(/script id \d+/gi,'script id')}
  }
  port.postMessage({event:'armed'})
 }catch(e){port.postMessage({event:'error',error:e.stack})}
})
await send('enable')
port.postMessage({event:'ready'})
