import {get} from 'node:http';
// Lab-only transport. The hook accepts only this run's private loopback fixtures.
import {createHash} from 'node:crypto';
let allowed,graphs,enforce;
export function initialize({start,manifests,check}){
  allowed=start;graphs=manifests['whole-graph'];enforce=check;
}
export async function resolve(specifier,context,next){
  if(specifier.startsWith(allowed)||context.parentURL?.startsWith(allowed)){
    const url=new URL(specifier,context.parentURL).href;
    if(!url.startsWith(allowed))throw Error('unexpected URL');
    return {shortCircuit:true,url};
  }
  return next(specifier,context);
}
export async function load(url,context,next){
  if(!url.startsWith(allowed))return next(url,context);
  const res=await new Promise((ok,fail)=>get(url,{agent:false,headers:{'X-Lab-Load':'1'}},ok).on('error',fail));
  const chunks=[];
  for await(const part of res)chunks.push(part);
  if(res.statusCode===404)throw Object.assign(Error('missing'),{code:'ERR_MODULE_NOT_FOUND'});
  if(res.statusCode!==200)throw Error('load '+res.statusCode);
  const source=Buffer.concat(chunks);
  const [mode,scenario,id,file]=url.slice(allowed.length).split('/');
  if(enforce&&mode==='whole-graph'){
    const trusted=Object.values(graphs).find(g=>g.id===id);
    const key={'entry.mjs':'entry','api.mjs':'api'}[file];
    if(!trusted||!key||createHash('sha256').update(source).digest('hex')!==trusted[key])
      throw Object.assign(Error('module mismatch'),{code:'LAB_INTEGRITY'});
  }
  return {format:'module',source,shortCircuit:true};
}
