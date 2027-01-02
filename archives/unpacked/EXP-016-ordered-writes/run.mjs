import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';
import {call} from './api.mjs';
const tmp=mkdtempSync(join(tmpdir(),'forx-edits-'));
let proc,exit,url,env;
const data={crashes:[],eviction:[],intent:[],ordered:{},limit:{}};
async function stop(){
 if(proc){proc.kill();await exit;proc=null}
}
async function start(file,mode,cut='none',action='none'){
 await stop();
 proc=spawn('python3',['server.py',join(tmp,file),mode,cut,action],{stdio:['ignore','pipe','inherit']});
 exit=once(proc,'exit');
 let msg='';
 for await(const chunk of proc.stdout){msg+=chunk;if(msg.includes('\n'))break}
 const {port,...rest}=JSON.parse(msg);
 env={node:process.version,...rest};url='http://127.0.0.1:'+port;
}
const state=()=>call(url+'/state');
const cmd=(seq='1',intent='red',add=7,stream='A')=>({stream,seq,intent,add});
const send=body=>call(url+'/edit',{method:'POST',body,timeout:6000});
const status=async body=>{try{return await send(body)}catch(e){if(e.status)return e.status;throw e}};
async function lose(body){
 await assert.rejects(send(body),e=>e instanceof TypeError&&!e.status);
 assert.deepEqual(await exit,[71,null]);proc=null;
}
try{
 for(const mode of ['split','atomic','head','guard']){
  for(const cut of ['before','mutated','recorded','committed']){
   const f=mode+cut;
   await start(f,mode,cut);await lose(cmd());
   await start(f,mode);
   const before=await state(),response=await send(cmd()),after=await state();
   const duplicate=mode==='split'&&['mutated','recorded'].includes(cut);
   assert.deepEqual(before,{total:duplicate||cut==='committed'?7:0,effects:duplicate||cut==='committed'?1:0,receipts:cut==='committed'?1:0});
   assert.deepEqual(after,{total:duplicate?14:7,effects:duplicate?2:1,receipts:1});
   assert.equal(response.revision,after.effects);
   data.crashes.push({mode,cut,disconnect:true,before,response,after});
  }
  const f=mode+'evict';
  await start(f,mode,'committed');await lose(cmd());
  await start(f,mode,'none','purge');const before=await state();
  const response=await send(cmd()),after=await state();
  assert.equal(after.effects,['head','guard'].includes(mode)?1:2);
  data.eviction.push({mode,before,response,after});
 }
 for(const mode of ['bodyOnly','head']){
  await start('intent'+mode,mode);
  const a=await send(cmd()),second=await status(cmd('1','blue')),s=await state();
  assert.deepEqual(second,mode==='head'?409:a);assert.equal(s.effects,1);
  data.intent.push({mode,second,s});
 }
 const o=data.ordered;
 await start('order','head','none','seed');
 o.gap=await status(cmd('2'));o.unknown=await status(cmd('1','red',7,'unknown'));
 assert.equal(o.gap,409);assert.equal(o.unknown,403);assert.equal((await state()).effects,0);
 const replies=await Promise.all(Array.from({length:16},()=>send(cmd())));
 assert(replies.every(r=>r.total===7&&r.revision===1&&r.intent==='red'));
 o.simultaneous=replies.length;o.same=await state();assert.equal(o.same.effects,1);
 o.changed=await status(cmd('1','red',9));assert.equal(o.changed,409);
 o.other=await send(cmd('1','green',3,'B'));assert.equal(o.other.total,10);
 o.replayed=await send(cmd());assert.deepEqual(o.replayed,replies[0]);
 const race=await Promise.all(['pink','yellow'].map(i=>status(cmd('2',i,2))));
 assert.equal(race.filter(r=>r===409).length,1);assert.equal(race.find(r=>r!==409).total,12);
 o.race=race.map(r=>r===409?409:200).sort();
 o.stale=await status(cmd());assert.equal(o.stale,410);
 o.numeric=await status(cmd(9007199254740992,'bad',1,'big'));assert.equal(o.numeric,400);
 o.big=[];
 for(const q of ['9007199254740992','9007199254740993']){
  const r=await send(cmd(q,'n'+q,1,'big'));assert.equal(r.seq,q);o.big.push(r.seq);
 }
 o.final=await state();assert.deepEqual(o.final,{total:14,effects:5,receipts:3});
 await start('order','head','none','retire');
 o.retired=await Promise.all(['pink','yellow'].map(i=>status(cmd('2',i,2))));
 assert.deepEqual(o.retired,[403,403]);assert.deepEqual(await state(),o.final);
 // Deliberate protocol violation: caller reassigns the unresolved command a new sequence.
 await start('restamp','head','committed');await lose(cmd());await start('restamp','head');
 data.limit.before=await state();data.limit.newSequence=await send(cmd('2'));data.limit.after=await state();
 assert.equal(data.limit.after.effects,2);
 const g=data.guarded={};
 await start('proof','guard','committed');await lose(cmd());
 await start('proof','guard','none','purge');
 g.blind=await status(cmd('2'));assert.equal(g.blind,412);
 g.freshIntentBlind=await status(cmd('2','blue'));assert.equal(g.freshIntentBlind,412);
 const first=await send(cmd());assert.equal(first.total,7);assert.match(first.next,/^[0-9a-f]{32}$/);
 assert.equal((await state()).effects,1);
 const other=await send(cmd('1','other',1,'B'));
 g.cross=await status({...cmd('2','blue'),prev:other.next});assert.equal(g.cross,412);
 g.sameIntent=await status({...cmd('2'),prev:first.next});assert.equal(g.sameIntent,409);
 const second={...cmd('2','blue'),prev:first.next};
 await start('proof','guard','committed');await lose(second);
 await start('proof','guard');
 g.stale=await status({...cmd('3','purple'),prev:first.next});assert.equal(g.stale,412);
 const copies=await Promise.all(Array.from({length:16},()=>send(second)));
 for(const r of copies)assert.deepEqual(r,copies[0]);
 assert.notEqual(copies[0].next,first.next);assert.equal(copies[0].revision,3);
 g.replays=copies.length;g.after=await state();assert.equal(g.after.effects,3);
 g.expired=await status(cmd());assert.equal(g.expired,410);
 // Intent reuse two rounds later, with an authentic current predecessor, is outside the bound.
 const old=await send({...cmd('3'),prev:copies[0].next});
 g.reusedOlderIntent=old;assert.equal(old.revision,4);assert.equal(old.total,22);
 console.log(JSON.stringify({env,...data},(k,v)=>k==='next'?'[omitted]':v,2));
}finally{await stop();rmSync(tmp,{recursive:true,force:true})}
