const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{gzipSync}=require('node:zlib');
const mod={exports:{}},parser=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
new Function('exports','module',parser)(mod.exports,mod);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const input='b233d1cb2a9e86f655f4ac5e5736ae70a25320706708695d4fbeb3a73094fd7f';
const src=fs.readFileSync('app/preview/public/course-'+input+'.js','utf8');
assert.equal(sha(src),input);
function analyze(s){
 const ast=mod.exports.parse(s,{ecmaVersion:'latest',sourceType:'module'});
 const funcs=new Map(),root=[],dead=[],kept=[];
 function ids(n,seen){
  if(!n||typeof n!=='object')return;
  if(n.type==='Identifier'){
   if(n.name==='eval'||n.name==='Function')throw Error('dynamic code requires review');
   seen.add(n.name);
  }
  for(const child of Object.values(n))ids(child,seen);
 }
 for(const item of ast.body){
  const refs=new Set();ids(item,refs);
  if(item.type==='FunctionDeclaration'){
   const name=item.id.name;refs.delete(name);funcs.set(name,{item,refs});
  }else root.push([item.start,refs]);
 }
 const why=new Map();
 function visit(name,from){
  if(!funcs.has(name)||why.has(name))return;
  why.set(name,from);
  for(const ref of funcs.get(name).refs)visit(ref,name)
 }
 for(const [pos,refs]of root)for(const ref of refs)visit(ref,'root@'+pos);
 for(const [name,{item}] of funcs){
  // Acorn indices are UTF-16 code units. Emit byte offsets for the Go builder.
  const info={name,start:Buffer.byteLength(s.slice(0,item.start)),end:Buffer.byteLength(s.slice(0,item.end))};
  if(why.has(name))kept.push({...info,from:why.get(name)});else dead.push(info)
 }
 const bytes=Buffer.from(s);let cursor=0;const parts=[];
 for(const f of dead){parts.push(bytes.subarray(cursor,f.start));cursor=f.end}
 parts.push(bytes.subarray(cursor));
 const code=Buffer.concat(parts).toString();
 mod.exports.parse(code,{ecmaVersion:'latest',sourceType:'module'});
 return {code,dead,kept,roots:root.length};
}
const {code,dead,kept,roots}=analyze(src);
const cut=(s,p)=>{const i=s.indexOf(p);assert(i>=0);return i};
const slice=src.slice(cut(src,'// example.org/div13/registry.ts'),cut(src,'// @goesm/runtime/natives.ts'))+src.slice(cut(src,'// Only the trace string'));
const dir=process.argv[2];fs.mkdirSync(dir);
const sizes={};
for(const [name,s] of Object.entries({original:src,slice,graph:code})){
 sizes[name]={sha:sha(s),bytes:Buffer.byteLength(s),gzip:gzipSync(s,{level:9}).length};
 fs.writeFileSync(dir+'/'+name+'.js',s)
}
const tests={};
function test(label,js,expected){
 const a=analyze(js);const lost=a.dead.map(x=>x.name);
 assert.deepEqual(lost,expected);
 tests[label]={lost,kept:a.kept.map(x=>x.name)}
}
test('cycle','function f(){g()}function g(){f()}function h(){}h()',['f','g']);
test('callback','function play(){}function install(f){globalThis.cb=f}install(play)',[]);
test('shadow','function spare(){}export function run(spare){return spare}',[]);
test('initializer','function effect(){return Date.now()}const unused=effect()',[]);
test('unicode','const x="🟢";function unused(){}export const y=x',['unused']);
test('default','function needed(){}export function f(cb=needed){cb()}',[]);
assert.throws(()=>analyze('function f(){}eval("f()")'),/dynamic/);
assert.throws(()=>analyze('function f(){}new Function("return 1")'),/dynamic/);
assert.equal(analyze(code).dead.length,0);
fs.writeFileSync(dir+'/plan.json',JSON.stringify({parser:mod.exports.version,parserHash:sha(parser),sizes,roots,dead,kept,tests},null,1)+'\n');
console.log(sizes,roots,dead.length,kept.length)
// Closed full-document profile: no in-page navigation clients.
// Keep even unused global initializers. Only remove reviewed function declarations.
const selected=mod.exports.parse(src,{ecmaVersion:'latest',sourceType:'module'}).body.filter(t=>{
 const f=t.type==='ExportNamedDeclaration'?t.declaration:t;
 return f?.type==='FunctionDeclaration'&&['cancelNavigation','visit','validWindow','record'].includes(f.id.name)
});
assert.equal(selected.length,4);
const drops=dead.concat(selected.map(t=>({name:(t.declaration||t).id.name,start:Buffer.byteLength(src.slice(0,t.start)),end:Buffer.byteLength(src.slice(0,t.end))}))).sort((a,b)=>a.start-b.start);
let b=Buffer.from(src);
for(const {start,end} of drops.slice().reverse())b=Buffer.concat([b.subarray(0,start),b.subarray(end)]);
const page=b.toString();
const after=analyze(page);
assert.equal(after.dead.length,0);
const pagePin=sha(b);
fs.writeFileSync(dir+'/page.js',b);
fs.writeFileSync(dir+'/page.json',JSON.stringify({input,output:pagePin,bytes:b.length,gzip:gzipSync(b,{level:9}).length,drops},null,1)+'\n');
console.log(pagePin,b.length,gzipSync(b,{level:9}).length)
