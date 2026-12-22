// Wiring only. Fake page, real VM realms and Node worker. Never count as a browser.
const fs=require('fs'),vm=require('vm'),{Worker}=require('worker_threads')
const dir=process.argv[2],source=f=>fs.readFileSync(dir+'/'+f+'.js','utf8')
const frame=vm.createContext({})
vm.runInContext(source('source'),frame)
let start
class StubWorker{
 constructor(file){
  this.w=new Worker(`
   const {parentPort,workerData}=require('worker_threads')
   globalThis.postMessage=x=>parentPort.postMessage(x)
   globalThis.importScripts=(...names)=>{for(const f of names)require('vm').runInThisContext(require('fs').readFileSync(workerData+'/'+f,'utf8'))}
   importScripts('worker.js')
   parentPort.on('message',data=>onmessage({data}))
  `,{eval:true,workerData:dir})
  this.w.on('error',e=>this.onerror(e))
  this.w.on('message',data=>this.onmessage({data}))
 }
 postMessage(...args){this.w.postMessage(...args)}
 terminate(){this.w.terminate()}
}
const out={},ctx=vm.createContext({setTimeout,clearTimeout,location:{search:''},Worker:StubWorker,
 document:{querySelector:s=>s==='iframe'?{contentWindow:frame}:out},addEventListener:(event,f)=>start=f})
for(const f of ['source','runtime','test'])vm.runInContext(source(f),ctx)
start().then(()=>{
 if(!out.textContent.includes('"finished"'))throw Error(out.textContent)
 fs.writeFileSync(dir+'/smoke.json',out.textContent+'\n')
})
