import {inspect} from './observer.mjs';
if(typeof self==='object'){
  self.onmessage=e=>self.postMessage(inspect(e.data));
}else{
  const {parentPort}=await import('node:worker_threads');
  parentPort.on('message',v=>parentPort.postMessage(inspect(v)));
}
