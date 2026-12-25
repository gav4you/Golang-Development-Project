import {runInNewContext,SourceTextModule,createContext} from 'node:vm'
import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const [input,output]=process.argv.slice(2)
const sha=s=>createHash('sha256').update(s).digest('hex'),text=p=>read(p,'utf8')
const acorn={},parser=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn']
runInNewContext(parser,{exports:acorn,module:{exports:acorn}})
const cases=JSON.parse(text(input+'/cases.json'))
const html=text('cmd/index.html'),ui=text('cmd/ui.js')
const suffix='// example.org/div13.ts\n'
function analyze(source){
 const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true})
 const declarations=ast.body.filter(x=>x.type==='FunctionDeclaration')
 const get=name=>{const hits=declarations.filter(x=>x.id.name===name);assert.equal(hits.length,1);return hits[0]}
 const start=get('Start'),play=get('Play')
 const ids=[]
 function visit(n,p){
  if(!n||!n.type)return
  if(n.type==='Identifier')ids.push({n,p})
  for(const v of Object.values(n))if(Array.isArray(v))for(const x of v)visit(x,n);else if(v?.type)visit(v,n)
 }
 visit(ast,null)
 const movable=[start,play],chain=[],path=[]
 const ref=(name,def)=>ids.filter(({n})=>n.name===name&&n!==def)
 let def=start.id
 const deny=(reason,uses=[])=>({policy:'bundle',reason,chain,path,uses:uses.map(({n,p})=>({line:n.loc.start.line,context:p.type,source:source.split('\n')[n.loc.start.line-1].slice(0,110)})),movable:[start,play]})
 if(ref('Play',play.id).length)return deny('Play referenced outside driver',ref('Play',play.id))
 for(;;){
  const uses=ref(def.name,def);path.push(def.name)
  if(uses.length!==1)return deny('expected exactly one use of '+def.name,uses)
  const {n,p}=uses[0]
  if(p.type==='CallExpression'&&p.callee===n&&p.arguments.length===0&&play.body.body.length===1&&play.body.body[0].type==='ReturnStatement'&&play.body.body[0].argument===p){
   return {policy:'split',reason:'only Play consumes this private chain',path:[...path,'Play'],chain,movable}
  }
  const top=ast.body.find(d=>d.type==='VariableDeclaration'&&d.declarations.length===1&&d.declarations[0]===p)
  if(!top||p.init!==n||p.id.type!=='Identifier'||!/^prepared[0-9]+$/.test(p.id.name))return deny('escape, mutation or non-alias initializer',uses)
  if(chain.includes(p.id.name))return deny('cycle')
  chain.push(p.id.name);movable.push(top);def=p.id
 }
}
function render(core,plan,mode){
 let entry=core,action='',loader='async function load(){return Play}\n'
 if(mode!=='bundle'){
  const move=['plan','copy'].includes(mode)?plan.movable:plan.movable.slice(0,2)
  let body=move.map(d=>core.slice(d.start,d.end)+'\n').join('')
  if(mode==='plan'&&plan.chain.length){
   const [start,play]=move,ref=play.body.body[0].argument.callee
   assert.equal(ref.name,plan.chain.at(-1))
   body=core.slice(start.start,start.end)+'\n'+core.slice(play.start,ref.start)+'Start'+core.slice(ref.end,play.end)+'\n'
  }
  for(const r of [...move].sort((a,b)=>b.start-a.start)){
   assert.equal(entry[r.end],'\n');entry=entry.slice(0,r.start)+entry.slice(r.end+1)
  }
  if(mode==='stub'){
   // Diagnostic control. An eager forwarding function keeps references valid but
   // cannot serve a call before the first import has completed.
   entry='var installed;\nfunction Start(){return installed(CountPlay,Dispatch)}\n'+core
   const start=plan.movable[0]
   entry=entry.replace(core.slice(start.start,start.end),'')
   action='export function run(CountPlay,Dispatch){\n'+core.slice(start.start,start.end)+'\nreturn Start();\n}\n'
   loader="async function load(){const m=await import('./action-"+sha(action)+".js');return ()=>{installed=m.run;return Play()}}\n"
  }else{
   action='export function run(CountPlay,Dispatch){\n'+body+'return Play();\n}\n'
   loader="async function load(){const m=await import('./action-"+sha(action)+".js');return ()=>m.run(CountPlay,Dispatch)}\n"
  }
 }
 entry+='\n{\n'+loader+ui+'}\n'
 return {entry,action,page:html.replace('@ENTRY@','course-'+sha(entry)+'.js')}
}
async function exercise({entry,action},expected){
 const button={},out=[],loads=[]
 const context=createContext({TextEncoder,TextDecoder,WebAssembly:undefined,URL,AbortController,performance,crypto:globalThis.crypto,setTimeout,clearTimeout,console,queueMicrotask,document:{querySelector:k=>k==='button'?button:k==='output'?{set textContent(x){out.push(x)}}:{}},addEventListener(){}},{codeGeneration:{strings:false,wasm:false}})
 let mod
 const evaluate=async code=>{
  const m=new SourceTextModule(code,{context,importModuleDynamically:async s=>{
   assert.equal(s,'./action-'+sha(action)+'.js')
   if(!mod){loads.push(s);mod=evaluate(action)}
   return mod
  }})
  await m.link(()=>{throw Error('static import')});await m.evaluate();return m
 }
 let phase='open',error=''
 try{
  await evaluate(entry)
  for(phase of ['first','repeat']){assert.equal(button.disabled,false);await button.onclick()}
 }catch(e){if(e.name==='AssertionError')throw e;error=phase+' '+e.name+' '+e.message}
 return {error,outputs:out.map(s=>s.split(' [')[0]),sha256:out.map(sha),match:!error&&out.join('\n')+'\n'===expected,downloads:loads.length}
}
const rows={},counts={bundle:0,move:0,stub:0,copy:0,selected:0}
for(const [name,spec] of Object.entries(cases)){
 const raw=text(input+'/'+name+'/twin.js')
 assert.equal(sha(raw),spec.js)
 const expected=text(input+'/'+name+'/expected.txt')
 const core=raw.split(suffix)[0],plan=analyze(core)
 assert.equal(plan.policy,spec.policy,name)
 const {movable,...decision}=plan
 const variants={bundle:render(core,plan,'bundle'),move:render(core,plan,'move'),stub:render(core,plan,'stub'),copy:render(core,plan,plan.policy==='split'?'copy':'bundle'),selected:render(core,plan,plan.policy==='split'?'plan':'bundle')}
 const outcome={}
 for(const [kind,site] of Object.entries(variants)){
  const r=await exercise(site,expected)
  if(r.match)counts[kind]++
  outcome[kind]={...r,actionSha:site.action?sha(site.action):null,openingGzip:gzipSync(site.entry,{level:9}).length+gzipSync(site.page,{level:9}).length,actionGzip:site.action?gzipSync(site.action,{level:9}).length:0}
 }
 assert.equal(outcome.copy.match,true,name)
 if(spec.policy==='split'&&name!=='direct')assert.equal(outcome.selected.actionSha,rows.direct.outcome.selected.actionSha)
 assert.equal(outcome.bundle.match,true,name)
 assert.equal(outcome.selected.match,true,name)
 assert.equal(outcome.selected.downloads,+(spec.policy==='split'))
 assert.equal(outcome.stub.match,!spec.invokedBeforeTap)
 assert.equal(outcome.move.match,name==='direct')
 const site=variants[process.argv[4]==='copy'?'copy':'selected']
 const files={}
 const dir=output+'/'+name
 mkdir(dir+'/public/course/1',{recursive:true})
 function put(file,s,why){
  files[file]={sha256:sha(s),decoded:Buffer.byteLength(s),gzip9:gzipSync(s,{level:9}).length,why}
  write(dir+'/public/'+file,s)
 }
 put('course/1/index.html',site.page,'Selected lesson titles')
 put('course-'+sha(site.entry)+'.js',site.entry,'Open, startup and controls. '+plan.reason)
 if(site.action)put('action-'+sha(site.action)+'.js',site.action,'Play calls Start with owner functions and 100 cues. Audited chain: '+plan.path.join(' -> '))
 const report={source:sha(raw),decision,files}
 write(dir+'/report.json',JSON.stringify(report,null,2)+'\n')
 rows[name]={...report,outcome}
}
write(output+'/audit.json',JSON.stringify({node:process.version,acorn:acorn.version,parser:sha(parser),zlib:process.versions.zlib,counts,rows},null,2)+'\n')
console.log(counts)
