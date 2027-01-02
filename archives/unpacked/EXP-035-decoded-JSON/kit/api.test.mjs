import {call} from './api.mjs';
import {createServer} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const counts={};
const server=createServer((req,res)=>{
 const p=req.url;counts[p]=(counts[p]||0)+1;
 res.setHeader('Content-Type','application/json');res.setHeader('X-Request-Id','local-01');
 if(p==='/stall') return;
 if(p==='/partial'){res.write('{');return}
 if(p==='/empty'){res.writeHead(204);return res.end()}
 if(p==='/wrong')res.setHeader('Content-Type','text/plain');
 if(p==='/invalid')return res.end('broken');
 if(p==='/denied')res.statusCode=403;
 if(p==='/busy'){res.statusCode=429;res.setHeader('Retry-After','10')}
 if(p==='/write'||p==='/down'||(p==='/retry'&&counts[p]===1))res.statusCode=503;
 res.end(JSON.stringify({id:'9007199254740993',text:'שלום'}));
});
server.listen(0,'127.0.0.1'); await once(server,'listening');
const run=(path,options)=>call('http://127.0.0.1:'+server.address().port+'/'+path,options);
try{
 const expected={id:'9007199254740993',text:'שלום'};
 assert.deepEqual(await run('ok'),expected);
 assert.deepEqual(await run('retry'),expected);assert.equal(counts['/retry'],2);
 await assert.rejects(run('down'),{status:503});assert.equal(counts['/down'],2);
 await assert.rejects(run('write',{method:'POST',body:{a:1}}),{status:503});assert.equal(counts['/write'],1);
 await assert.rejects(run('denied'),{status:403,requestId:'local-01'});
 await assert.rejects(run('busy'),{status:429});assert.equal(counts['/busy'],1);
 assert.equal(await run('empty'),null);
 await assert.rejects(run('invalid'),SyntaxError);
 await assert.rejects(run('wrong'),TypeError);
 await assert.rejects(run('stall',{timeout:100}),{name:'TimeoutError'});
 await assert.rejects(run('partial',{timeout:100}),{name:'TimeoutError'});
 const c=new AbortController();const pending=run('stall',{signal:c.signal});setTimeout(()=>c.abort(),30);
 await assert.rejects(pending,{name:'AbortError'});
 console.log(JSON.stringify({runtime:process.version,passed:12,requests:counts},null,2));
}finally{server.close();server.closeAllConnections()}
