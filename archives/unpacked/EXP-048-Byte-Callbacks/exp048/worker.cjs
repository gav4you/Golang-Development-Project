const {parentPort,workerData}=require('node:worker_threads')
const fs=require('fs'),vm=require('vm')
globalThis.WebAssembly=undefined
vm.runInThisContext(fs.readFileSync(workerData+'/runtime.js','utf8')+'\n'+fs.readFileSync('receive.js','utf8'))
parentPort.on('message',v=>parentPort.postMessage(observe(v)))
