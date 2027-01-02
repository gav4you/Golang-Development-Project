import {SourceMap,stripTypeScriptTypes} from 'node:module'
import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const [input,output]=process.argv.slice(2)
const out=resolve(output);mkdir(out)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const save=(key,x)=>write(join(out,key),typeof x==='string'?x:JSON.stringify(x,null,2)+'\n')
const txt=f=>read(join(input,'bounded',f),'utf8')
const probes=JSON.parse(read(join(input,'probes.json')))
const original=JSON.parse(txt('bundle.mjs.map'))
const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function vlq(n){
 let v=Math.abs(n)*2+(n<0),s=''
 do{s+=abc[(v%32)+(v>=32?32:0)];v=Math.floor(v/32)}while(v)
 return s
}
// Encode unambiguous zero-based triples at the output columns of the second transform.
function encode(rows){
 let prev=[0,0,0]
 return {version:3,sources:original.sources,names:[],mappings:rows.map(row=>{
  let col=0
  return row.map(([x,loc])=>{
   let v=vlq(x-col);col=x
   if(loc){for(let i=0;i<3;i++)v+=vlq(loc[i]-prev[i]);prev=loc}
   return v
  }).join(',')
 }).join(';')}
}
const loc=e=>e.originalSource==null?null:[original.sources.indexOf(e.originalSource),e.originalLine,e.originalColumn]
const m1=new SourceMap(original)
function points(s,map){
 return s.split('\n').map((line,y)=>{
  const points=[]
  for(let x=0;x<=line.length;x++){
   const e=map.findEntry(y,x)
   if(e.generatedLine===y&&e.generatedColumn===x)points.push([x,e])
  }
  return points
 })
}
const text=txt('bundle.mjs').split('//# sourceMappingURL=')[0]
const old=points(text,m1)
const summaries=[],files={}
const native=(dir,enabled)=>new Map(execFileSync(process.execPath,[enabled?'--enable-source-maps':'--no-enable-source-maps','app.mjs'],{cwd:dir,encoding:'utf8'}).trim().split('\n').map(x=>JSON.parse(x)))
function frame(s){
 const f=s.match(/([^/\\ ]+\.(?:mjs|go|ts)):(\d+):(\d+)\)?$/)
 assert(f,s);return [f[1],+f[2],+f[3]]
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
for(const layout of ['sync','async']){
 // Add types on the generated-only first line. No mapped Go code changes columns.
 let ts=text.replace('snap(id,e)','snap(id:string,e:Error)')
 if(layout==='async')ts=ts.replace(/^(.*)$/m,'$1 await Promise.resolve();').replaceAll('\n','\r\n')
 const transformed=stripTypeScriptTypes(ts,{mode:'transform',sourceMap:true,sourceUrl:'bridge.ts'})
 const [js,inline]=transformed.split('//# sourceMappingURL=data:application/json;base64,')
 assert.ok(inline)
 const outer=JSON.parse(Buffer.from(inline,'base64'))
 const final=js+'//# sourceMappingURL=app.mjs.map\n'
 const steps=points(js,new SourceMap(outer))
 save(layout+'-bridge.ts',ts);save(layout+'-outer.json',outer)
 for(const version of ['A','B','C']){
  const sources=original.sources.map(name=>{
   let s=txt(name)
   if(version!=='A')s='// build context\n'+s
   if(version==='C')s=s.replaceAll('\n','\r\n')
   return s
  })
  const inner=encode(old.map(row=>row.map(([x,e])=>{
   const p=loc(e);if(p&&version!=='A')p[1]++;return [x,p]
  })))
  if(version==='A')assert.equal(inner.mappings.replace(/;+$/,''),original.mappings.replace(/;+$/,''))
  const go=new SourceMap(inner)
  const rows=steps.map(row=>row.map(([x,e])=>{
   assert.equal(e.originalSource,'bridge.ts')
   const p=go.findEntry(e.originalLine,e.originalColumn)
   return [x,loc(p)]
  }))
  const id=layout+'-'+version,dir=join(out,id)
  mkdir(dir);write(join(dir,'app.mjs'),final);save(id+'/inner.json',inner)
  const digests=original.sources.map((n,i)=>{write(join(dir,n),sources[i]);return [n,sha(sources[i])]})
  const raw=native(dir,false);assert.equal(raw.size,224)
  for(const mode of (version==='A'?['drop','fence','full','safe']:['safe'])){
   // drop omits unmapped segments. fence only emits boundaries between runs including line starts.
   const compact=rows.map(row=>row.filter((v,i)=>mode==='full'||(mode==='safe'&&v[1]!==null)||(mode==='drop'?v[1]!==null:i===0||!equal(v[1],row[i-1][1]))))
   const map=JSON.stringify(encode(compact))
   write(join(dir,'app.mjs.map'),map);save(id+'/'+mode+'.map',map)
   const actual=native(dir,true);assert.equal(actual.size,224)
   const nodeMap=new SourceMap(JSON.parse(map))
   const counts={id,mode,bytes:Buffer.byteLength(map),wrong:0,helper:0,lookup:0,tokenOffset:0}
   const observed=[]
   for(const p of probes){
    const [file,y,x]=frame(raw.get(p.id))
    assert.equal(file,'app.mjs')
    const line=js.split('\n')[y-1];assert.equal(line.slice(x-1,x+8),'new Error')
    const src=sources[original.sources.indexOf(p.file)].split(/\r?\n/)
    const target=src.findIndex(l=>l.includes('QUAL:'))+(p.role==='after'?1:0)
    const known=['before','after'].includes(p.role)
    const want=known?[p.file,target+1,src[target].indexOf('fmt.Print')+1]:[file,y,x]
    const got=frame(actual.get(p.id))
    const l=loc(nodeMap.findEntry(y-1,x-1))
    const entry=l?[original.sources[l[0]],l[1]+1,l[2]+1]:[file,y,x]
    if(!equal(got,want))counts[known?'wrong':'helper']++
    if(!equal(entry,want))counts.lookup++
    const e=nodeMap.findOrigin(y,x+4)
    const errorToken=e.fileName?[e.fileName,e.lineNumber,e.columnNumber]:null
    if(known&&!equal(errorToken,want))counts.tokenOffset++
    observed.push({probe:p.id,raw:[file,y,x],want,got,entry,errorToken})
   }
   summaries.push(counts)
   save(id+'/'+mode+'-frames.json',observed)
   if(mode==='safe'){
    const manifest={schema:1,script:sha(final),map:sha(map),sources:digests}
    const key=sha(JSON.stringify(manifest))
    save(id+'/manifest.json',{key,manifest})
    files[id]={key,manifest,observed}
   }
  }
  write(join(dir,'app.mjs.map'),read(join(dir,'safe.map')))
 }
}
save('composition.json',summaries);console.log(summaries)
const compare=[]
for(const layout of ['sync','async']){
 const get=k=>files[layout+'-'+k]
 const [a,b,c]=['A','B','C'].map(get)
 assert.equal(a.manifest.script,b.manifest.script)
 assert.equal(b.manifest.script,c.manifest.script)
 assert.notEqual(a.manifest.map,b.manifest.map)
 assert.equal(b.manifest.map,c.manifest.map)
 assert.notEqual(b.key,c.key)
 // Run B against A's map. Keep both the failing frames and the original sidecar.
 const dir=join(out,layout+'-B'),path=join(dir,'app.mjs.map')
 const exact=read(path)
 let stale
 try{write(path,read(join(out,layout+'-A','safe.map')));stale=native(dir,true)}
 finally{write(path,exact)}
 const staleRows=b.observed.map(p=>({id:p.probe,expected:p.want,got:frame(stale.get(p.probe))}))
 const wrong=staleRows.filter(x=>!equal(x.got,x.expected))
 assert.equal(wrong.length,112)
 assert(wrong.every(x=>x.got[1]+1===x.expected[1]&&x.got[0]===x.expected[0]&&x.got[2]===x.expected[2]))
 save(layout+'-stale.json',staleRows)
 const countChanged=c.manifest.sources.filter(([name,h],i)=>b.manifest.sources[i][1]!==h).length
 assert.equal(countChanged,28)
 const map=mode=>new SourceMap(JSON.parse(read(join(out,layout+'-A',mode+'.map'))))
 const [full,safe,fence]=['full','safe','fence'].map(map)
 const code=read(join(out,layout+'-A','app.mjs'),'utf8').split('//# sourceMappingURL=')[0]
 let units=0,changed=0
 for(const [i,line] of code.split('\n').entries())for(let x=0;x<line.length;x++){
  units++
  const look=m=>[loc(m.findEntry(i,x)),m.findOrigin(i+1,x+1)]
  const base=look(full)
  assert.deepEqual(look(safe),base)
  if(!equal(look(fence),base))changed++
 }
 compare.push({layout,staleWrong:wrong.length,changedSourcesWithIdenticalMap:countChanged,units,changedByFence:changed,changedBySafe:0})
}
save('comparison.json',compare);console.log(compare)
