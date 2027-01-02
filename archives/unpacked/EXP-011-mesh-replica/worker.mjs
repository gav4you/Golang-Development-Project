import {parentPort,workerData} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {receiver} from './replica.mjs';
const apply=receiver(workerData.size,workerData.epoch);
parentPort.on('message',m=>{
 const state=apply(m);
 parentPort.postMessage({applied:true,revision:m.revision,epoch:m.epoch,digest:createHash('sha256').update(state).digest('hex')});
});
