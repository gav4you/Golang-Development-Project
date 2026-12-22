import {SourceTextModule} from 'node:vm';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
const dir=process.argv[2], media='92d4ce4abc925d1b9379cad336138016cb19287017b30850cffd2e391b8559ca';
const allowed={current:'B',pair:'BC',retained:'ABC'},log=[];
let stage='ABC',after=false;
const server=createServer(async(req,res)=>{
 const path=req.url;
 let status=200, b, type='text/javascript';
 try{
  assert.equal(req.method,'GET');
  if(path==='/65.json'){b=JSON.stringify('x'.repeat(63));type='application/json'}
  else{
   assert.match(path,/^\/[a-zA-Z0-9./-]+$/);assert(!path.includes('..'));
   let [,mode,policy,mount,...rest]=path.split('/');
   if(!['pool','copies'].includes(mode)){
     if(mode==='assets')mode='root';
     assert(['doc','root','depth'].includes(mode));
     b=await readFile(dir+(path.startsWith('/assets/')?'/root':'')+path+(path.endsWith('/')?'index.html':''));
   }else{
     assert.equal(mount,'forx');
     if(after){
     b=await readFile(dir+'/'+mode+'-'+policy+'/'+rest.join('/')+(path.endsWith('/')?'index.html':''));
     if(path.endsWith('.mp4'))type='video/mp4';
    }else if(path.endsWith('/')){
      b=await readFile(dir+'/pages-'+mode+'/'+stage+'/'+rest.join('/')+'index.html')
     }else{
      b=await readFile(dir+'/'+mode+'/'+rest.join('/'));
      assert.equal(sha(b),rest.at(-1).split('.')[0]);
      if(path.endsWith('.mp4'))type='video/mp4';
     }
   }
   if(path.endsWith('/'))type='text/html';
  }
 }catch(e){status=e.code==='ENOENT'||e.message==='expired'?404:500;b='missing'}
 log.push([path,status]);res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});res.end(b)
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port+'/';
const cache=new Map();
async function load(url){
 const key=url.href;
 assert(key.startsWith(base));
 if(cache.has(key))return cache.get(key);
 const r=await fetch(key,{redirect:'error'});
 if(r.status===404)throw Object.assign(Error(key),{code:'ERR_MODULE_NOT_FOUND'});
 assert.equal(r.status,200);
 assert.equal(r.headers.get('content-type'),'text/javascript');
 const mod=new SourceTextModule(await r.text(),{
  identifier:key,initializeImportMeta(meta){meta.url=key},
  importModuleDynamically(spec){return load(new URL(spec,key))}
 });
 await mod.link(()=>{throw Error('unexpected static import')});
 await mod.evaluate();cache.set(key,mod);return mod
}
async function getModule(url){return (await load(url)).namespace}
async function entry(url){
 const r=await fetch(url);assert.equal(r.status,200);
 const src=(await r.text()).match(/src="([^"]+)"/)[1];
 return new URL(src,url);
}
async function check(m){
 try{assert.equal(await m.call(base+'65.json',{maxBytes:64}),'x'.repeat(63));return 'accepted'}
 catch(e){if(e instanceof RangeError&&e.message==='JSON payload limit exceeded')return 'rejected';throw e}
}
const routing=[],rollback=[];
try{
 for(const mode of ['root','doc','depth'])for(const route of ['','watch/','he/watch/']){
  const doc=base+mode+'/forx/'+route;
  const url=await entry(doc);
  let result;
  try{const mod=await getModule(url);result=[mod.revision,await check(await mod.lazy())]}
  catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;result=['missing']}
  assert.deepEqual(result,mode==='root'?['owner','accepted']:mode==='doc'&&route?['missing']:['project','rejected']);
  routing.push([mode,route,...result])
 }
 for(const mode of ['copies','pool'])for(const policy of Object.keys(allowed)){
  const prefix=base+mode+'/'+policy+'/forx/',tabs=[];
  after=false;
  for(stage of 'ABC'){
   const url=await entry(prefix+'he/watch/');assert(url.href.startsWith(prefix));
   const mod=await getModule(url);assert.equal(mod.revision,stage);
   tabs.push(mod)
  }
  stage='B';after=true;
  assert.equal((await getModule(await entry(prefix))).revision,'B');
  const results=[];
  for(const mod of tabs){
   try{
    const m=await mod.lazy();assert.equal(m.tag,mod.revision);
    assert.equal(await check(m),'rejected');
    const v=await fetch(mod.clip);assert.equal(v.status,200);assert.equal(sha(Buffer.from(await v.arrayBuffer())),media);
    results.push(m.tag)
   }catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;results.push('missing')}
  }
  assert.equal(results.filter(x=>x!=='missing').join(''),allowed[policy]);
  rollback.push([mode,policy,...results])
 }
 assert(!log.some(x=>x[1]===500));
 console.log(JSON.stringify({routing,rollback,log},null,1))
}finally{server.close();server.closeAllConnections()}

