import {createServer} from 'node:http'
import {once} from 'node:events'
import {gzipSync as gzip,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as eq} from 'node:util'
import assert from 'node:assert/strict'
import {call as kit} from './kit/api.mjs'
import {client as oldClient} from './api.mjs'
import {client as newClient} from './candidate/api.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const arena={capacity:1048576,maxActive:4}
const old=oldClient(arena),fresh=newClient(arena)
const methods=['kit','arena','lf','length','sha256']
const rows=[],calls=[]
let current,requests=0
const server=createServer((req,res)=>{
 const {wire,expected,headers,mode}=current
 requests++
 const h={'Content-Type':'application/json','Content-Encoding':'gzip',
 'X-ForX-JSON-Bytes':String(expected.length),'X-ForX-JSON-SHA256':sha(expected),...headers}
 for(const k of Object.keys(h))if(h[k]===null)delete h[k]
 if(mode==='chunked'){res.writeHead(200,h);res.write(wire);res.end()}
 else if(mode==='shortHTTP'){res.writeHead(200,{...h,'Connection':'close','Content-Length':wire.length+5});res.end(wire)}
 else {res.writeHead(200,{...h,'Content-Length':wire.length});res.end(wire)}
})
server.listen(0,'127.0.0.1');await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
const correct=out=>out==='exact'
async function run(name,document,wire,{headers={},mode='fixed',cap=Buffer.byteLength(document),cut=null}={}){
 const expected=Buffer.from(document),wanted=JSON.parse(document)
 current={wire,expected,headers,mode}
 let strict
 try{const data=gunzipSync(wire);strict=expected.equals(data)?'bytes match':data.toString().slice(0,60)}catch(e){strict='error:'+e.code}
 const row={name,mode,cap,cut,wireBytes:wire.length,wireSHA:sha(wire),intendedSHA:sha(expected),strict}
 for(const check of methods){
  const opts={maxBytes:cap,check}
  try{
   const value=await (check==='kit'?kit(url):check==='arena'?old.call(url,opts):fresh.call(url,opts))
   row[check]=eq(value,wanted)?'exact':'WRONG '+JSON.stringify(value).slice(0,60)
  }catch(e){row[check]='reject '+(e.cause?.code||e.message)}
 }
 for(const c of [old,fresh]){const s=c.stats();assert.ok(s.clean&&!s.used&&!s.queued&&!s.active)}
 rows.push(row)
 return row
}
const value='123456\n'
const groups={}
try{
 for(const [label,doc] of [['integer',value],['exponent','-12.345e+6\n'],['object','{"n":123456}\n'],['string','"שלום"\n']]){
  for(const level of [0,6,9]){
   const body=gzip(doc,{level})
   for(let cut=1;cut<=body.length;cut++){
    const r=await run(label+'-'+level,doc,body.subarray(0,cut),{cut})
    if(cut===body.length)assert.ok(methods.every(m=>correct(r[m])))
    else {
     assert.ok(r.strict.startsWith('error:'))
     for(const c of ['lf','length','sha256'])assert.ok(!r[c].startsWith('WRONG'))
    }
   }
  }
 }
 const cuts=rows.filter(r=>r.strict.startsWith('error:'))
 assert.ok(cuts.some(r=>r.arena==='WRONG 123'))
 for(const r of cuts){
  const counts=groups[r.name]??={cuts:0,wrongKit:0,wrongArena:0,lfWrong:0,lengthWrong:0,shaWrong:0,shaExact:0}
  counts.cuts++
  for(const [m,k] of Object.entries({kit:'wrongKit',arena:'wrongArena',lf:'lfWrong',length:'lengthWrong',sha256:'shaWrong'}))if(r[m].startsWith('WRONG'))counts[k]++
  if(correct(r.sha256))counts.shaExact++
 }
 const parts=['12','34','56\n'].map(s=>gzip(s))
 const join=(...ix)=>Buffer.concat(ix.map(i=>parts[i]))
 const special=async(...args)=>{let r=await run(...args);calls.push(r);return r}
 const bad=(r,m)=>assert.ok(r[m].startsWith('WRONG'),JSON.stringify(r))
 const reject=(r,m)=>assert.ok(r[m].startsWith('reject'),JSON.stringify(r))
 for(const mode of ['fixed','chunked']){
  let good=await special('three members',value,join(0,1,2),{mode})
  assert.ok(methods.every(m=>correct(good[m])))
  let a=await special('lost tail member',value,join(0,1),{mode})
  bad(a,'arena');reject(a,'lf');reject(a,'length')
  let b=await special('lost middle member',value,join(0,2),{mode})
  bad(b,'lf');reject(b,'length')
  let c=await special('swapped first two',value,join(1,0,2),{mode})
  bad(c,'length');bad(c,'lf')
  let d=await special('LF restored after cut',value,gzip('123\n'),{mode})
  bad(d,'lf')
  for(const r of [a,b,c,d])reject(r,'sha256')
 }
 const object='{"id":"9007199254740993","text":"שלום"}\n'
 const pieces=['{"id":"','9007','1992','54740993","text":"שלום"}\n'].map(s=>gzip(s))
 for(const mode of ['fixed','chunked']){
  for(const [name,order] of [['intact object',[0,1,2,3]],['lost ID digits',[0,1,3]],['swapped ID digits',[0,2,1,3]]]){
   const r=await special(name,object,Buffer.concat(order.map(i=>pieces[i])),{mode})
   if(name==='intact object'){assert.ok(methods.every(m=>correct(r[m])));continue}
   bad(r,'arena');bad(r,'lf');reject(r,'sha256')
   if(order.length===4)bad(r,'length');else reject(r,'length')
  }
 }
 const wrong=join(1,0,2)
 bad(await special('recomputed header on wrong body',value,wrong,{headers:{'X-ForX-JSON-SHA256':sha('341256\n')}}),'sha256')
 const body=gzip(value)
 for(const headers of [{'X-ForX-JSON-SHA256':null},{'X-ForX-JSON-Bytes':null},{'X-ForX-JSON-SHA256':'xyz'},{'X-ForX-JSON-Bytes':'07'}])
  reject(await special('metadata '+JSON.stringify(headers),value,body,{headers}),'sha256')
 const crc=Buffer.from(body);crc[crc.length-8]^=1
 for(const r of [await special('bad CRC',value,crc),await special('HTTP short',value,body.subarray(0,15),{mode:'shortHTTP'})])
  for(const m of methods)reject(r,m)
 const large='"'+'a'.repeat(262141)+'"\n'
 const big=await special('256 KiB exact',large,gzip(large))
 assert.ok(methods.every(m=>correct(big[m])))
 const over=await special('one excess decoded space',large,gzip(large+' '))
 for(const m of methods.slice(1))reject(over,m)
 assert.equal(requests,rows.length*methods.length)
 const native=process.binding('natives')['internal/deps/undici/undici']
 const p=native.indexOf('decoders.push(zlib.createGunzip(')
 assert.ok(p>=0)
 const runtime={node:process.version,undici:process.versions.undici,zlib:process.versions.zlib,v8:process.versions.v8,os:process.platform,arch:process.arch,bundledSourceSHA:sha(native),finishFlush:native.slice(p,native.indexOf('}));',p)).includes('finishFlush: zlib.constants.Z_SYNC_FLUSH')}
 assert.ok(runtime.finishFlush)
 const summary={runtime,requests,groups,controls:calls.map(({name,mode,strict,kit,arena,lf,length,sha256})=>({name,mode,strict,kit,arena,lf,length,sha256})),old:old.stats(),fresh:fresh.stats()}
 console.log(JSON.stringify({summary,rows},null,2))
}finally{server.close();server.closeAllConnections()}
