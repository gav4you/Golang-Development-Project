import {createServer} from 'node:http';
import {once} from 'node:events';
import {strict as assert} from 'node:assert';
import {call} from './api.mjs';
import './diagnostic.js';
const tokens=new Set(['123-abc','abc-123','123-456','456-123','12345678-90ab-4def-8000-123456789abc','a'.repeat(64),'7','xyz']);
for(const a of ['123','abc','4de','a56'])for(const b of ['987','xyz','7fg','g89'])for(const sep of ['-','_','.']){
  tokens.add(a+sep+b);tokens.add(b+sep+a);
}
const invalid=[undefined,null,'','x y','x\n','a'.repeat(65),'א','x\u2069y','x\u202ey','x\u200by',4];
for(const id of invalid)assert.equal(forxDiagnostic(id),null);
const ids=[...tokens], fields=[];
const server=createServer((req,res)=>{
  const i=Number(req.url.slice(1));
  res.writeHead(400,{'X-Request-Id':ids[i]});res.end();
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
try{
 for(const [i,id] of ids.entries()){
  const url='http://127.0.0.1:'+server.address().port+'/'+i;
  let caught;
  try{await call(url)}catch(e){caught=e}
  assert.equal(caught.status,400);assert.equal(caught.requestId,id);
  const field=forxDiagnostic(caught.requestId);assert.equal(field.id,id);fields.push(field);
 }
 console.log(JSON.stringify({node:process.version,invalidRejected:invalid.length,fields},null,2))
}finally{server.close();server.closeAllConnections()}
