import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const run=(...args)=>execFileSync(process.execPath,['run.mjs',...args],{timeout:24000,encoding:'utf8'});
const cases=[['results',[]],['http',['--http']],['checked',['--check']]];
const records=cases.map(([name])=>JSON.parse(readFileSync(name+'.json')));
const [disk,http,checked]=records;
assert.deepEqual(http.rows,disk.rows);
assert.deepEqual(http.fetches,checked.fetches);
for(const rec of records){
  assert.equal(rec.rows.length,11);
  assert.deepEqual(rec.manifests,disk.manifests);
  for(const mode of ['entry-only','whole-graph','shared-edge']){
    const all=mode==='whole-graph';
    const scenarios=['cold','warm-upgrade','late-rollback',...(all?['purged','overwritten']:[])];
    for(const scenario of scenarios){
      const r=rec.rows.find(x=>x.mode===mode&&x.scenario===scenario);
      assert.equal(r.preflightMatches,true);
      assert.equal(r.priorModuleReused,scenario==='warm-upgrade'?!all:null);
      const rolled=scenario==='late-rollback'&&!all;
      const overwritten=scenario==='overwritten';
      const missing=scenario==='purged';
      const legacy=rolled||overwritten||r.priorModuleReused;
      assert.equal(r.sourceAtUse,missing?'missing':rolled||overwritten?'legacy':'bounded');
      const error=missing?'ERR_MODULE_NOT_FOUND':overwritten&&rec.check?'LAB_INTEGRITY':undefined;
      assert.equal(r.loadError,error);
      assert.deepEqual(r.controls,error?[]:[63,64,65,1024].map(n=>[n,legacy||n<=64?'accepted':'rejected']));
      if(rec.http){
        const gets=rec.fetches.filter(([p])=>p.startsWith(mode+'/'+scenario+'/')&&p.endsWith('/api.mjs')).map(x=>x[1]);
        const {legacy:l,bounded:b}=rec.manifests[mode];
        assert.deepEqual(gets,scenario==='warm-upgrade'?(all?[l.api,b.api]:[l.api]):[missing?null:legacy?l.api:b.api]);
      }
    }
  }
}
console.log('11 cases per configuration verified, including HTTP module request sequences.');
for(const [name,flags] of cases){
  const saved=readFileSync(name+'.json','utf8');
  for(let i=1;i<=3;i++){
    const actual=run(...flags);
    const {runtime,v8,...rest}=JSON.parse(actual),original=JSON.parse(saved);
    assert.deepEqual(rest,((({runtime,v8,...x})=>x)(original)));
    console.log(name,i,runtime,v8,actual===saved?'byte identical':'same evidence, different metadata or formatting');
  }
}
