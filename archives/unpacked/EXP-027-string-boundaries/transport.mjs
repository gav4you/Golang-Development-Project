import {client} from './api.mjs';
import {goRange,textField} from './bridge.mjs';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const hexes=JSON.parse(readFileSync(0,'utf8'));
const rows={valid:0,invalid:0,strictChanged:0,defaultRuneDifferences:0,keepBOMRuneDifferences:0,validSplits:0,independentSplitFailures:0,streamFailures:0};
const ordinary=new TextDecoder(),keep=new TextDecoder('utf8',{ignoreBOM:true}),strict=new TextDecoder('utf8',{fatal:true});
for(const h of hexes){
 const a=Uint8Array.from(Buffer.from(h,'hex'));
 const runes=Array.from(goRange([a]),r=>String.fromCodePoint(r[1])).join('');
 rows.defaultRuneDifferences+=+(ordinary.decode(a)!==runes);
 rows.keepBOMRuneDifferences+=+(keep.decode(a)!==runes);
 let s,valid=true;
 try{s=strict.decode(a)}catch(e){assert(e instanceof TypeError);valid=false}
 if(valid){rows.valid++;rows.strictChanged+=+(Buffer.from(s).toString('hex')!==h)}
 else rows.invalid++;
 for(let j=0;j<=a.length;j++){
  const parts=[a.subarray(0,j),a.subarray(j)];
  if(valid){
   rows.validSplits++;
   rows.independentSplitFailures+=+(parts.map(p=>keep.decode(p)).join('')!==runes);
  }
  let got;
  try{got=textField(parts)}catch(e){assert(e instanceof TypeError)}
  if(valid?got!==runes:got!==undefined)rows.streamFailures++;
 }
}
assert.equal(rows.streamFailures,0);
const anchor=new TextEncoder().encode('é雪a');
assert.deepEqual([anchor.length,[...goRange([anchor])].length,anchor[0]],[6,3,195]);
const logs=[],records=new Map();
const server=createServer(async(req,res)=>{
 const id=new URL(req.url,'http://localhost').searchParams.get('id');
 const chunks=[];for await(const c of req)chunks.push(c);
 const {add}=JSON.parse(Buffer.concat(chunks));
 records.set(id,records.get(id)+add);logs.push([req.method,req.url,Buffer.from(id).toString('hex')]);
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({id,total:records.get(id)}))
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const c=client({capacity:256});
const writes=[];
try{
 for(const [name,decode] of [['replace',a=>ordinary.decode(a)],['fatal',a=>strict.decode(a)],['field',a=>textField([a.subarray(0,2),a.subarray(2)])]]){
  records.clear();for(const s of ['7','\ufeff7','\ufffd7'])records.set(s,0);
  const start=logs.length;
  for(const h of ['37','efbbbf37','efbfbd37','e28237']){
   let id;
   try{id=decode(Buffer.from(h,'hex'))}catch(e){assert.equal(h,'e28237');assert(e instanceof TypeError);continue}
   const url=new URL('http://127.0.0.1:'+server.address().port+'/edit');
   url.searchParams.set('id',id);
   const x=await c.call(url,{method:'POST',body:{add:1},maxBytes:256});
   assert.equal(x.id,id)
  }
  const totals=[...records.values()];
  assert.deepEqual(totals,({replace:[2,0,2],fatal:[2,0,1],field:[1,1,1]})[name]);
  assert.equal(logs.length-start,name==='replace'?4:3);
  writes.push({name,totals,requests:logs.slice(start)})
 }
 assert(c.stats().clean);
 console.log(JSON.stringify({rows,writes},null,2))
}finally{server.close();server.closeAllConnections()}
