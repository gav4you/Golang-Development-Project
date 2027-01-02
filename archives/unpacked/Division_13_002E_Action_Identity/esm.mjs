// Independent control using the built-in ESM loader, no vm or HTTP resolver.
import {readFileSync as read, mkdtempSync,rmSync,cpSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
Object.defineProperty(globalThis,'WebAssembly',{value:undefined})
const results=[]
for(const mode of ['query','pair','leaf'])for(const a of ['order','barrier'])for(const b of ['order','barrier']){
 const dir=mkdtempSync(join(tmpdir(),'d13-'))
 try{
  const source=c=>process.argv[2]+'/'+c+'/'+mode
  const stage=c=>{
   if(mode==='query'){
    cpSync(source(c)+'/course.js?v='+c,dir+'/course.js')
    cpSync(source(c)+'/action.js',dir+'/action.js')
   }else cpSync(source(c),dir,{recursive:true})
  }
  stage(a)
  let n=0
  const out={},btn={set onclick(f){this.fn=f;n++}}
  globalThis.document={querySelector:q=>q==='button'?btn:out}
  const html=read(dirSource(a),'utf8')
  function dirSource(c){return source(c)+'/course/1/index.html'}
  await import(new URL(html.match(/src="([^"]+)"/)[1],pathToFileURL(dir+'/course/1/index.html')))
  const obs=[out.textContent];stage(b)
  for(let i=0;i<2;i++){await btn.fn();obs.push(out.textContent)}
  const expected=read('inputs/'+a+'/'+(a==='order'?'native.txt':'model.expected'),'utf8').trimEnd().split('\n')
  const same=obs.every((s,i)=>s===expected[i])
  assert.equal(n,mode==='query'?2:1);assert.equal(same,mode!=='query'||a===b)
  results.push({mode,a,b,n,same,values:obs.map(s=>s.split(' [')[0])})
 }finally{rmSync(dir,{force:true,recursive:true})}
}
console.log(JSON.stringify(results,null,2))
