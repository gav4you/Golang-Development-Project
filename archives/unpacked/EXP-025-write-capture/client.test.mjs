import {writer} from './stream.mjs';
import {call} from './api.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync,renameSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';
const tmp=mkdtempSync(join(tmpdir(),'forx-client-')),f=join(tmp,'record');
let fail='';
const store={read:()=>JSON.parse(readFileSync(f,'utf8')),replace:s=>{
 if(fail===(s.pending?'before':'after'))throw Error('store failed');
 writeFileSync(f+'.tmp',JSON.stringify(s),{mode:0o600});renameSync(f+'.tmp',f);
}};
const child=spawn('python3',['server.py',join(tmp,'data'),'guard','none','none'],{stdio:['ignore','pipe','inherit']});
const exit=once(child,'exit');
try{
 let line='';for await(const chunk of child.stdout){line+=chunk;if(line.includes('\n'))break}
 const base='http://127.0.0.1:'+JSON.parse(line).port,url=base+'/edit',state=()=>call(base+'/state');
 store.replace({url,stream:'A',seq:'1',prev:null,pending:null});
 fail='before';await assert.rejects(writer(url,store).submit(7),/store failed/);
 const initial=await state();assert.equal(initial.effects,0);
 fail='after';await assert.rejects(writer(url,store).submit(7),/store failed/);
 const uncertain=await state();assert.equal(uncertain.effects,1);
 fail='';const fresh=writer(url,store);
 await assert.rejects(fresh.submit(7),/pending/);
 await assert.rejects(writer(url+'2',store).resume(),/reconcile/);
 const pending=fresh.resume();await assert.rejects(fresh.resume(),/busy/);
 const recovered=await pending;assert.equal(recovered.revision,1);
 await assert.rejects(fresh.resume(),/empty/);
 const next=await fresh.submit(7);assert.equal(next.revision,2);
 const final=await state();assert.deepEqual(final,{total:14,effects:2,receipts:1});
 console.log(JSON.stringify({initial,uncertain,recovered,next,final},null,2))
}finally{child.kill();await exit;rmSync(tmp,{recursive:true,force:true})}
