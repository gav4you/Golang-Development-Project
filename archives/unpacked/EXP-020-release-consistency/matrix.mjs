// Identical test logic for native file imports and the opt-in browser run.
export async function matrix({base, stage, inspect, endpoint, manifests,check=false,browserPolicy=false}){
  const rows=[];
  for(const mode of ['entry-only','whole-graph','shared-edge']){
    for(const scenario of ['cold','warm-upgrade','late-rollback','purged','overwritten']){
      if(['purged','overwritten'].includes(scenario) && mode!=='whole-graph') continue;
      const key=mode+'/'+scenario+'/';
      const root=new URL(key,base);
      const scoped=mode!=='entry-only';
      function url(v){
        return new URL(scoped ? manifests[mode][v].id+'/entry.mjs' : 'entry.mjs?r='+v,root);
      }
      const api=new URL(mode==='shared-edge'?'../shared/api.mjs':'./api.mjs',url('bounded'));
      const expected=manifests[mode].bounded;
      const legacy=manifests[mode].legacy;
      let earlier;
      if(scenario==='warm-upgrade'){
        await stage(key,'legacy');
        earlier=await (await import(url('legacy'))).lazy();
      }
      await stage(key,'bounded');
      const entry=await import(url('bounded'));
      if(entry.version!=='bounded') throw Error('wrong entry');
      const preflight=await inspect(api);
      if(preflight!==expected.api) throw Error('preflight mismatch');
      if(scenario==='late-rollback') await stage(key,'legacy');
      if(['purged','overwritten'].includes(scenario)) await stage(key,scenario);
      const atUse=await inspect(api);
      const disk=atUse===expected.api?'bounded':atUse===legacy.api?'legacy':atUse===null?'missing':'unknown';
      let mod,loadError;
      try {mod=await entry.lazy()}
      catch(e){
        const purged=scenario==='purged'&&disk==='missing'&&(e.code==='ERR_MODULE_NOT_FOUND'||e.name==='TypeError');
        const blocked=check&&scenario==='overwritten'&&disk==='legacy'&&e.code==='LAB_INTEGRITY';
        const uncertain=browserPolicy&&scenario==='overwritten'&&disk==='legacy'&&e.name==='TypeError';
        if(!purged&&!blocked&&!uncertain) throw e;
        loadError=e.code||e.name;
      }
      const controls=[];
      if(mod) for(const n of [63,64,65,1024]){
        let result;
        try {
          const data=await mod.call(endpoint+'?n='+n,{maxBytes:64});
          if(data!=='x'.repeat(n-2)) throw Error('unexpected payload');
          result='accepted';
        } catch(e){
          if(!(e instanceof RangeError && e.message==='JSON payload limit exceeded')) throw e;
          result='rejected';
        }
        controls.push([n,result]);
      }
      rows.push({mode,scenario,preflightMatches:preflight===expected.api,sourceAtUse:disk,
        priorModuleReused:earlier?mod===earlier:null,loadError,controls});
    }
  }
  return rows;
}
