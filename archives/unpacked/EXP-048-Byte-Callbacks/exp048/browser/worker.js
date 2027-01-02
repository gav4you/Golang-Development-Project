globalThis.WebAssembly=undefined;
importScripts('runtime.js','receive.js');
onmessage=e=>postMessage(observe(e.data));
