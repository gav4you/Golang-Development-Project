// Local endpoint smoke test only. This is not a browser.
import assert from 'node:assert/strict'
const button={},out={}
globalThis.document={querySelector:q=>q==='button'?button:out}
const real=globalThis.fetch
globalThis.fetch=(u,o)=>real(new URL(u,'http://127.0.0.1:8039/'),o)
await import('./browser.mjs')
await button.onclick()
const report=JSON.parse(out.textContent)
console.log(JSON.stringify(report,null,2))
assert.equal(report.rows.length,16)
for(const r of report.rows){
 const expected=r.mode==='isolated'||r.mode==='prefix'||(r.mode==='bounded'&&r.extra)
 assert.equal(r.cue.outcome,expected?'ok':'TimeoutError')
 assert.equal(r.others.filter(x=>x.outcome==='ok').length,(!r.extra||r.mode==='prefix')?4:0)
}
