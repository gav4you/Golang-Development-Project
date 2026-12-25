import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
import assert from 'node:assert/strict';
const [start,flag]=process.argv.slice(2);
assert.match(start,/^http:\/\/127\.0\.0\.1:\d+\/[a-f0-9-]{36}\/$/);
const origin=new URL(start).origin;
const check=flag==='enforce';
const manifests=JSON.parse(process.env.LAB_GRAPHS);
const config={endpoint:start+'payload',manifests,check};
const {register}=await import('node:module');
register(new URL('./http-hook.mjs',import.meta.url),{data:{start,manifests,check}});
const request=(path,options)=>fetch(start+path,{redirect:'error',...options});
assert.equal((await request('')).status,200);
assert.deepEqual(await (await request('graphs')).json(),manifests);
const html=await (await request('?integrity')).text();
const map=JSON.parse(html.split('<script type="importmap">')[1].split('</script>')[0]);
assert.equal(Object.keys(map.integrity).length,20);
for(const [path,digest] of Object.entries(map.integrity)){
  const [,,,id,filename]=path.split('/');
  const rec=Object.values(manifests['whole-graph']).find(g=>g.id===id);
  assert.equal(digest,'sha256-'+Buffer.from(rec[filename.split('.')[0]],'hex').toString('base64'));
}
Object.assign(config,{base:start,async stage(key,v){
  const r=await request('stage?'+new URLSearchParams({key,v}),{method:'POST',headers:{Origin:origin}});
  assert.equal(await r.text(),'ok');
},async inspect(url){
  const r=await fetch(url,{cache:'no-store',redirect:'error'});
  if(r.status===404)return null;
  assert.equal(r.status,200);return sha(new Uint8Array(await r.arrayBuffer()));
}});

const {matrix}=await import(start+'matrix.mjs');
console.log(JSON.stringify(await matrix(config)));
