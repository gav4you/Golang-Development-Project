import {SourceMap,createRequire} from 'node:module';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {execFileSync as exec} from 'node:child_process';
import {basename,resolve} from 'node:path';
import assert from 'node:assert/strict';
const [root,output,optional]=process.argv.slice(2);
const file=p=>read(p,'utf8');
const spec=JSON.parse(file(root+'/probes.json'));
assert.equal(spec.length,224);
const require=createRequire(process.execPath);
const moz=optional?require(optional):null;
const version=optional?require(optional+'/package.json').version:null;
if(optional)assert.equal(version,'0.5.7');
const observations=[],summary={};
const frame=(s)=>{
 const m=s.match(/([^/\\ ]+\.(?:mjs|go)):(\d+):(\d+)\)?$/);
 assert(m,s);
 return [m[1],+m[2],+m[3]];
};
const result=(src,l,c)=>src==null?null:[basename(src),l,c];
for(const mode of ['bytes','runes','units','guard','precise','bounded']){
 const folder=resolve(root,mode);
 const map=JSON.parse(file(folder+'/bundle.mjs.map'));
 const bundle=file(folder+'/bundle.mjs').split('\n');
 const nodeMap=new SourceMap(map);
 const mozMap=moz?new moz.SourceMapConsumer(map):null;
 const run=flag=>new Map(exec(process.execPath,[flag,'bundle.mjs'],{cwd:folder,encoding:'utf8'}).trim().split('\n').map(s=>JSON.parse(s)));
 const raw=run('--no-enable-source-maps'), mapped=run('--enable-source-maps');
 assert.equal(raw.size,spec.length);assert.equal(mapped.size,spec.length);
 let counts=summary[mode]={};
 for(const p of spec){
   const go=file(folder+'/'+p.file).split('\n');
   const line=go.findIndex(l=>l.includes('QUAL:'))+(p.role==='after'?1:0);
   const expected=['prefix','helper'].includes(p.role)?null:[p.file,line+1,go[line].indexOf('fmt.Print')+1];
   if(expected)assert(expected[2]>0);
   const loc=frame(raw.get(p.id));
   const js=bundle[p.line-1],col=js.indexOf('new Error()',js.indexOf(JSON.stringify(p.id)))+1;
   assert.deepEqual(loc,['bundle.mjs',p.line,col]);
   const stack=frame(mapped.get(p.id));
   if(stack[0]==='bundle.mjs')assert.deepEqual(stack,loc);
   const e=nodeMap.findEntry(p.line-1,col-1),o=nodeMap.findOrigin(p.line,col);
   const got={stack:stack[0]==='bundle.mjs'?null:stack,entry:result(e.originalSource,e.originalLine+1,e.originalColumn+1),origin:result(o.fileName,o.lineNumber,o.columnNumber)};
   if(mozMap){
     const m=mozMap.originalPositionFor({line:p.line,column:col-1});
     got.mozilla=result(m.source,m.line,m.column+1);
   }
   observations.push({mode,id:p.id,loc,expected,got});
   for (const [reader,res] of Object.entries(got)){
      const c=counts[reader]??={wrongTarget:0,inline:0,newline:0,prefix:0};
      if(JSON.stringify(res)!==JSON.stringify(expected))c[expected?'wrongTarget':p.role==='prefix'?'prefix':p.layout]++;
   }
 }
}
write(output,JSON.stringify({node:process.version,v8:process.versions.v8,mozilla:version,summary,observations},null,1)+'\n');
console.log(JSON.stringify(summary,null,1));
