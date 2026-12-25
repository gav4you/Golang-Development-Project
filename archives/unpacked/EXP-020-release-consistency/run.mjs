import {createHash,randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {matrix} from './matrix.mjs';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=x=>readFile(new URL(x,import.meta.url));
const matrixSource=await read("matrix.mjs");
const modules={legacy:await read('legacy.mjs'),bounded:await read('bounded.mjs')};
assert.equal(sha(modules.legacy),'15f5fa96bb0117a3270323d84d2267d8c9e9f77058c5f3a03be538e824b9ada4');
assert.equal(sha(modules.bounded),'2756ecb61698acf98f94e5570ba2d9b2738da4c3d327f03f8b45b109dbcd05b2');
const manifests={},entries={};
for(const mode of ['entry-only','whole-graph','shared-edge']){
  manifests[mode]={}; entries[mode]={};
  for(const version of Object.keys(modules)){
    const edge=mode==='shared-edge'?'../shared/api.mjs':'./api.mjs';
    const entry=entries[mode][version]=`export const version="${version}"; export const lazy=()=>import("${edge}");`;
    const graph={entry:sha(entry),edge,api:sha(modules[version])};
    manifests[mode][version]={...graph,id:sha(JSON.stringify(graph))};
  }
}
const folder=await mkdtemp(join(tmpdir(),'forx020-'));
const base=pathToFileURL(folder+'/');
const virtual=new Map(),fetches=[];
async function put(name,data){
  const file=fileURLToPath(new URL(name,base));
  if(data===null){virtual.delete(name);await rm(file);return}
  virtual.set(name,data);
  await mkdir(dirname(file),{recursive:true});await writeFile(file,data);
}
async function stage(key,v){
  assert.match(key,/^(entry-only|whole-graph|shared-edge)\/(cold|warm-upgrade|late-rollback|purged|overwritten)\/$/);
  const mode=key.split('/')[0];
  if(v==='purged'||v==='overwritten'){
    assert.equal(mode,'whole-graph');
    return put(key+manifests[mode].bounded.id+'/api.mjs',v==='purged'?null:modules.legacy);
  }
  assert.ok(['legacy','bounded'].includes(v));
  const prefix=mode==='entry-only'?key:key+manifests[mode][v].id+'/';
  await put(prefix+'entry.mjs',entries[mode][v]);
  await put(mode==='shared-edge'?key+'shared/api.mjs':prefix+'api.mjs',modules[v]);
}
async function inspect(url){
  try{return sha(await readFile(url))}catch(e){if(e.code==='ENOENT')return null;throw e}
}
const token='/'+randomUUID()+'/';
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  try{
    const u=new URL(req.url,'http://127.0.0.1');
    assert.ok(u.pathname.startsWith(token));
    const name=u.pathname.slice(token.length);
    if(req.headers['x-lab-load']==='1')fetches.push([name+u.search,name==="matrix.mjs"?sha(matrixSource):virtual.has(name)?sha(virtual.get(name)):null]);
    if(name==='payload'){
      const n=Number(u.searchParams.get('n'));assert.ok([63,64,65,1024].includes(n));
      res.setHeader('Content-Type','application/json');return res.end(JSON.stringify('x'.repeat(n-2)));
    }
    if(name==='stage' && req.method==='POST' && req.headers.origin===origin){
      await stage(u.searchParams.get('key'),u.searchParams.get('v'));return res.end('ok');
    }
    if(!name){
      res.setHeader('Content-Type','text/html');
      const page=(await read('browser.html')).toString();
      if(!u.searchParams.has('integrity'))return res.end(page);
      const integrity={};
      for(const scenario of ['cold','warm-upgrade','late-rollback','purged','overwritten']){
        for(const g of Object.values(manifests['whole-graph'])){
          for(const part of ['api','entry']){
            const path='./whole-graph/'+scenario+'/'+g.id+'/'+part+'.mjs';
            integrity[path]='sha256-'+Buffer.from(g[part],'hex').toString('base64');
          }
        }
      }
      return res.end(page.replace('<!--map-->','<script type="importmap">'+JSON.stringify({integrity})+'</script>'));
    }
    if(name==='graphs'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(manifests))}
    res.setHeader('Content-Type','text/javascript');
    if(name==='matrix.mjs')return res.end(matrixSource);
    if(virtual.has(name))return res.end(virtual.get(name));
    res.writeHead(404).end();
  }catch{res.writeHead(400).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const start=origin+token;
try{
  if(process.argv.includes('--browser')){
    console.log(start);
    await new Promise(resolve=>{process.once('SIGINT',resolve);process.once('SIGTERM',resolve)});
  }else{
    const check=process.argv.includes('--check');
    const http=process.argv.includes('--http')||check;
    let rows;
    if(http){
      const {execFile}=await import('node:child_process');
      const {promisify}=await import('node:util');
      const client=fileURLToPath(new URL('client.mjs',import.meta.url));
      const {stdout}=await promisify(execFile)(process.execPath,[client,start,check?'enforce':'observe'],
        {timeout:15000,env:{...process.env,LAB_GRAPHS:JSON.stringify(manifests)}});
      rows=JSON.parse(stdout);
    }else rows=await matrix({base,stage,inspect,endpoint:start+'payload',manifests});
    console.log(JSON.stringify({runtime:process.version,v8:process.versions.v8,http,check,manifests,rows,fetches},null,2));
  }
}finally{
  server.close();server.closeAllConnections();await rm(folder,{recursive:true,force:true});
}
