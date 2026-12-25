// Only for the test harness. Stub two DOM properties, run actual emitted ES modules.
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});
const button={disabled:true},out={};
globalThis.document={querySelector(q){if(q==='output')return out;if(q==='button')return button;throw Error(q)}};
await import(pathToFileURL(process.argv[2]).href);
let values=[out.textContent];
for(let i=0;i<2;i++) {
 assert.equal(button.disabled,false);
 await button.onclick();
 assert.equal(button.disabled,false);
 values.push(out.textContent)
}
console.log(JSON.stringify(values));
