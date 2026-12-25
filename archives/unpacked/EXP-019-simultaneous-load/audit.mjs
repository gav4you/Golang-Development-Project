import {cadence} from './cadence.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2]||'raw';
const read=p=>readFileSync(dir+'/'+p,'utf8');
const [keys,...records]=read('summary.csv').trim().split(/\r?\n/).map(x=>x.split(','));
const rows=records.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]])));
const result=[];
for(const trial of [1,2,3]){
 const pair={trial};
 for(const mode of ['isolated','shared','split']){
  const x=JSON.parse(read(trial+'-'+mode+'.json'));
  const r=rows.find(v=>+v.trial===trial&&v.mode===mode);
  assert.equal(x.mode,mode);
  const reads=x.events.filter(e=>e.type==='read'),draws=x.events.filter(e=>e.type==='draw');
  const a=cadence(reads);
  for(const key of ['launchP95','callP95','dueToResultP95'])assert(Math.abs(a[key]-r[key])<0.00051);
  assert.equal(a.late.length,+r.missingSlots);assert.equal(a.peak,+r.maxPerBin);assert.equal(a.empty,+r.emptyBins);
  for(const e of reads){
   const matches=x.arrivals.filter(y=>y.key===String(e.k));
   assert(matches.length===1&&matches[0].at>=e.dispatch&&matches[0].at<=e.end);
  }
  const overlaps=(e,time)=>e.dispatch<=time&&time<=e.end;
  pair[mode]={missed:a.late,missesDueInsideDraw:a.late.filter(k=>draws.some(d=>overlaps(d,25+100*k))).length,
   callsStartedInsideDraw:reads.filter(e=>draws.some(d=>overlaps(d,e.dispatch))).length,
   drawsWithVideoLog:draws.filter(e=>x.frames.some(f=>overlaps(e,f.at))).length,
   drawOverruns:draws.filter(e=>e.end-e.due>250).length};
  if(mode!=='isolated'){
   assert.equal(draws.length,16);
   assert.equal(pair[mode].drawsWithVideoLog,16);
   assert.equal(r.videoFlag,'False');assert.equal(+r.ptsStepErrors,0);
  }
 }
 const [s,t]=['shared','split'].map(mode=>rows.find(v=>+v.trial===trial&&v.mode===mode));
 pair.splitReducedBoth=+t.missingSlots<+s.missingSlots&&+t.dueToResultP95<+s.dueToResultP95;
 pair.videoCountDelta=+t.videoFrames-s.videoFrames;
 pair.splitDrawP95Higher=+t.drawP95>+s.drawP95;
 result.push(pair);
}
// Two artificial traces have identical raw call times and counts. Only scheduling differs.
const good=Array.from({length:40},(_,k)=>({k,due:25+k*100,dispatch:25+k*100,end:27+k*100}));
const burst=good.map(e=>e.k%2?e:{...e,dispatch:e.dispatch+100,end:e.end+100});
const baseline=cadence(good),bunched=cadence(burst);
assert.equal(baseline.callP95,bunched.callP95);assert.equal(bunched.late.length,20);
for(const edit of [a=>a.pop(),a=>a[0].k=1,a=>a[2].dispatch=NaN,a=>a[3].due++,a=>a[5].end=0]){
 const input=structuredClone(good);edit(input);assert.throws(()=>cadence(input));
}
console.log(JSON.stringify({result,synthetic:{baseline,bunched},invalidTracesRejected:5},null,2));
