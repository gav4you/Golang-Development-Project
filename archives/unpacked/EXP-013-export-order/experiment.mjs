import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,readdirSync,rmSync,existsSync} from 'node:fs';
import {join,resolve,dirname,relative,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=p=>readFileSync(p,'utf8');
const root=resolve(process.argv[2]);
const replay=process.argv[2]==='--replay';
const archived=replay?JSON.parse(read(new URL('vectors.json',import.meta.url))):null;
const host=replay?archived.host:JSON.parse(read(join(root,'package.json')));
assert.equal(host.name,'npm');
const entries=[];
function packages(dir){
 if(!existsSync(dir))return;
 for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
  if(!e.isDirectory()||e.name.startsWith('.'))continue;
  const path=join(dir,e.name);
  if(e.name.startsWith('@')){packages(path);continue}
  const raw=readFileSync(join(path,'package.json'));
  const m=JSON.parse(raw.toString('utf8'));
  entries.push({name:m.name,version:m.version,fingerprint:hash(raw),e:m.exports,dir:path});
  packages(join(path,'node_modules'));
 }
}
if(replay)entries.push(...archived.vectors);
else packages(join(root,'node_modules'));
const fixtures={
 importFirst:{import:'./client.js',default:'./fallback.js'},
 defaultFirst:{default:'./fallback.js',import:'./client.js'},
 nodeFirst:{node:'./host.js',browser:'./client.js',default:'./other.js'},
 nested:{browser:{import:'./browser.js',default:'./legacy.js'},default:'./fallback.js'},
 moduleFirst:{module:'./shared.js',browser:'./web.js',default:'./other.js'},
 blocked:{import:null,default:'./general.js'},
 array:[{unmatched:'./unused.js'},{import:'./via-array.js',default:'./array-fallback.js'}],
 scalar:'./same.js',
 subpathOnly:{'./feature':'./feature.js'},
 typesFirst:{types:'./entry.d.ts',default:'./entry.js'}
};
const profiles={
 browser:['browser','import','module'],explicitBrowser:['browser','import'],declaration:['browser','import','types'],
 host:['node','import','module-sync','node-addons'],hostPlusBrowser:['node','import','module-sync','node-addons','browser']
};
function sorted(v){
 if(Array.isArray(v))return v.map(sorted);
 if(!v||typeof v!=='object')return v;
 assert.ok(Object.keys(v).every(k=>/^[\x20-\x7e]+$/.test(k)));
 return Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])]));
}
function encode(v){
 if(Array.isArray(v))return ['a',v.map(encode)];
 if(v&&typeof v==='object')return ['o',Object.entries(v).map(([k,x])=>[k,encode(x)])];
 return ['v',v];
}
function decode([tag,v]){
 if(tag==='a')return v.map(decode);
 if(tag==='o')return Object.fromEntries(v.map(([k,x])=>[k,decode(x)]));
 return v;
}
function scope(e,conditions,request='.'){
 return hash(JSON.stringify(['experiment-1',process.version,request,[...new Set(conditions)].sort(),encode(e)]));
}
const tmp=mkdtempSync(join(tmpdir(),'forx-exports-'));
let policy=[];
const hook=registerHooks({resolve(s,ctx,next){
 if(!s.startsWith('lab-probe-'))return next(s,ctx);
 return next(s,{...ctx,conditions:policy,parentURL:pathToFileURL(join(tmp,'probe.mjs')).href});
}});
let count=0;
function targets(e){
 const name='lab-probe-'+count++;
 const path=join(tmp,'node_modules',name);
 mkdirSync(path,{recursive:true});
 writeFileSync(join(path,'package.json'),JSON.stringify({name,type:'module',exports:e}));
 function pick(conds){
   policy=conds;
   try{
    const href=import.meta.resolve(name);
    const out=relative(path,fileURLToPath(href)).split(sep).join('/');
    assert.ok(!out.startsWith('../'));return './'+out;
   }catch(err){
    if(!['ERR_PACKAGE_PATH_NOT_EXPORTED','ERR_INVALID_PACKAGE_TARGET','ERR_INVALID_PACKAGE_CONFIG'].includes(err.code))throw err;
    return err.code;
   }
 }
 return Object.fromEntries(Object.entries(profiles).map(([k,c])=>{
   const t=pick(c);assert.equal(pick([...c].reverse()),t);return [k,t];
 }));
}
function compare({name,version,e,fingerprint,dir,observedMissing}){
 const tagged=decode(JSON.parse(JSON.stringify(encode(e))));
 assert.equal(JSON.stringify(e),JSON.stringify(tagged));
 const original=targets(e),reordered=targets(sorted(e)),roundtrip=targets(tagged);
 assert.deepEqual(original,roundtrip);
 for(const c of Object.values(profiles)){
  assert.equal(scope(e,c),scope(e,[...c].reverse()));
  assert.notEqual(scope(e,c),scope(e,c,'./feature'));
  assert.notEqual(scope(e,c),scope(e,[...c,'another']));
 }
 const missing=dir?[...new Set([...Object.values(original),...Object.values(reordered)])].filter(path=>path.startsWith('./')&&!existsSync(join(dir,path))):(observedMissing??[]);
 return {name,version,fingerprint,original,reordered,missing,roundtripEqual:true,
 changed:Object.keys(profiles).filter(k=>original[k]!==reordered[k])};
}
try{
 const controls=Object.entries(fixtures).map(([name,e])=>compare({name,e}));
 const probe=n=>controls.find(x=>x.name===n);
 assert.equal(probe('importFirst').original.browser,'./client.js');
 assert.equal(probe('importFirst').reordered.browser,'./fallback.js');
 assert.equal(probe('nodeFirst').original.browser,'./client.js');
 assert.equal(probe('nodeFirst').original.hostPlusBrowser,'./host.js');
 assert.equal(probe('blocked').original.browser,'ERR_PACKAGE_PATH_NOT_EXPORTED');
 assert.equal(probe('blocked').reordered.browser,'./general.js');
 assert.equal(probe('moduleFirst').original.browser,'./shared.js');
 assert.equal(probe('moduleFirst').original.explicitBrowser,'./web.js');
 assert.equal(probe('subpathOnly').original.browser,'ERR_PACKAGE_PATH_NOT_EXPORTED');
 assert.equal(probe('scalar').changed.length,0);
 assert.equal(JSON.stringify(sorted(fixtures.importFirst)),JSON.stringify(sorted(fixtures.defaultFirst)));
 assert.notEqual(scope(fixtures.importFirst,profiles.browser),scope(fixtures.defaultFirst,profiles.browser));
 const eligible=entries.filter(m=>m.e!==undefined);
 const installed=eligible.map(compare);
 function summarize(rows){
  return Object.fromEntries(Object.keys(profiles).map(k=>[k,{
    missingOriginal:rows.filter(r=>r.missing.includes(r.original[k])).length,selected:rows.filter(r=>r.original[k].startsWith('./')).length,
    unavailable:rows.filter(r=>r.original[k].startsWith('ERR_')).length,
    changed:rows.filter(r=>r.changed.includes(k)).length,
    changed_after_pair_roundtrip:rows.filter(r=>!r.roundtripEqual).length
  }]));
 }
 const summary={node:process.version,npm:host.version,packageDirectories:replay?archived.packageDirectories:entries.length,eligible:installed.length,uniqueManifestHashes:new Set(installed.map(r=>r.fingerprint)).size,
 controls:summarize(controls),installed:summarize(installed),hostPlusBrowserDisagrees:installed.filter(x=>x.original.browser!==x.original.hostPlusBrowser).map(x=>x.name),
 implicitModuleEffect:installed.filter(x=>x.original.browser!==x.original.explicitBrowser).map(x=>x.name)};
 if(!replay && process.argv[3]==='--capture'){
   const vectors=eligible.map(({name,version,fingerprint,e},i)=>({name,version,fingerprint,e,observedMissing:installed[i].missing}));
   writeFileSync(new URL('vectors.json',import.meta.url),JSON.stringify({host:{name:host.name,version:host.version},packageDirectories:entries.length,vectors},null,2)+'\n',{flag:'wx'});
 }
 console.log(JSON.stringify({summary,profiles,controls,installed},null,2));
} finally{hook.deregister();rmSync(tmp,{recursive:true,force:true})}
