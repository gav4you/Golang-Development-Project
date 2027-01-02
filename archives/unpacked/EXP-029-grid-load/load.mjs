import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {strict as assert} from 'node:assert';
import {call} from './api.mjs';
const clock=()=>Number(process.hrtime.bigint())/1e6;
const at=(when,run)=>new Promise((resolve,reject)=>{
 function step(){
  const wait=when-clock();
  if(wait>0)return setTimeout(step,Math.max(1,Math.floor(wait)));
  try{resolve(run())}catch(e){reject(e)}
 }
 step();
});
const dur=4000;
if(!isMainThread){
 const {role,base}=workerData;
 const draw=role!=='client'?createRequire(import.meta.url)('./draw.node'):null;
 if(draw)assert.equal(draw(),-1);
 if(role!=='render')assert.equal((await call(base+'warm')).key,'warm');
 const ready=once(parentPort,'message');
 parentPort.postMessage('ready');
 const [start]=await ready;
 const now=()=>clock()-start;
 // Pre-enqueue all deadlines in chronological order. Never drop overdue work.
 const plan=[];
 if(draw)for(let k=0;k<16;k++)plan.push({type:'draw',k,due:k*250});
 if(role!=='render')for(let k=0;k<40;k++)plan.push({type:'read',k,due:k*100+25});
 plan.sort((a,b)=>a.due-b.due);
 const events=await Promise.all(plan.map(p=>at(start+p.due,async()=>{
  const dispatch=now();
  if(p.type==='draw')assert.equal(draw(),p.k);
  else {
   const result=await call(base+p.k,{timeout:8000});
   assert.deepEqual(result,{id:'9007199254740993',key:String(p.k),label:'שלום'});
  }
  return {...p,dispatch,end:now()};
 })));
 parentPort.postMessage(events);
}else{
 const mode=process.argv[2];assert(['shared','isolated','split'].includes(mode));
 const arrivals=[],frames=[],workers=[];
 let ff,start;
 const server=createServer((req,res)=>{
  const key=req.url.slice(1);
  if(key!=='warm')arrivals.push({key,at:clock()-start});
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify({id:'9007199254740993',key,label:'שלום'}));
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/';
 const killer=setTimeout(()=>{ff?.kill();process.exit(2)},22000);
 try{
  const roles=mode==='shared'?['shared']:mode==='split'?['client','render']:['client'];
  for(const role of roles)workers.push(new Worker(new URL(import.meta.url),{workerData:{role,base}}));
  await Promise.all(workers.map(async w=>assert.equal((await once(w,'message'))[0],'ready')));
  if(mode!=='isolated'){
   ff=spawn('ffmpeg',['-nostdin','-hide_banner','-nostats','-loglevel','info','-stream_loop','-1','-readrate','1','-readrate_initial_burst','0','-threads','3','-i','synthetic-8k30.mp4','-an','-vf','showinfo=checksum=0','-fps_mode','passthrough','-f','null','-'],{stdio:['ignore','ignore','pipe']});
   await new Promise((ok,bad)=>{
    ff.on('error',bad);ff.once('exit',()=>bad(Error('FFmpeg exited during warmup')));
    createInterface({input:ff.stderr}).on('line',line=>{
     const m=line.match(/showinfo.*?\bn:\s*(\d+)\s+pts:\s*(-?\d+).*?s:7680x4320\b/);
     if(m){frames.push({index:+m[1],pts:+m[2],at:clock()});if(frames.length===15)ok()}
     if(/error|invalid|unrecognized/i.test(line))console.error(line);
    });
   });
  }
  start=clock()+250;
  const all=workers.map(w=>once(w,'message'));
  workers.forEach(w=>w.postMessage(start));
  const events=(await Promise.all(all)).flat(2);
  await at(start+dur+200,()=>{});
  if(ff){
   assert.equal(ff.exitCode,null);
   const closed=once(ff,'close');ff.kill('SIGINT');await closed;
   for(const f of frames)f.at-=start;
  }
  console.log(JSON.stringify({layout:process.env.LAYOUT,usage:process.resourceUsage(),rss:process.memoryUsage.rss(),mode,version:process.version,dur,events,arrivals,frames},(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2));
 }finally{
  clearTimeout(killer);
  if(ff&&!ff.killed)ff.kill();
  await Promise.all(workers.map(w=>w.terminate()));
  server.close();server.closeAllConnections();
 }
}
