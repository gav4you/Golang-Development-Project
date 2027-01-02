// Proposed ES module boundary for generated Go []byte, ordinary same-realm bytes only.
// A borrowed producer always keeps its original. The transfer list owns a fresh exact copy.
function bytes(view) {
  if (!(view instanceof Uint8Array) || !(view.buffer instanceof ArrayBuffer) ||
      view.buffer.resizable || view.buffer.detached) throw new TypeError("expected live fixed local bytes");
  return new Uint8Array(view); // copies just the view, also rejects detached inputs
}
export function sendBorrowed(port, view) {
  const payload = bytes(view);
  port.postMessage(payload, [payload.buffer]);
}
// An internal producer can fill a new fixed buffer directly, without exposing a mutable view.
// This deliberately small demo only supports writing byte values. No trust in width as proof.
export function makeWriter(length) {
  if (!Number.isSafeInteger(length) || length < 0 || length > 16*1024*1024) throw new RangeError('length');
  let owned = new Uint8Array(length);
  function live(){if (!owned) throw new Error('writer consumed')}
  return Object.freeze({
    put(i,b) {
      live();
      if (!Number.isInteger(i) || i<0 || i>=length || !Number.isInteger(b) || b<0 || b>255)
        throw new RangeError('index or byte');
      owned[i]=b;
    },
    send(port) {
      live();
      const value=owned;
      owned=null; // consumed even on synchronous failure, no retry ambiguity
      port.postMessage(value,[value.buffer]);
    }
  });
}
