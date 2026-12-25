// Reference transport for local conformance tests. JSON responses only.
export async function call(url,{method='GET',body,signal,timeout=3000}={}){
  const deadline=AbortSignal.timeout(timeout);
  const combined=signal?AbortSignal.any([signal,deadline]):deadline;
  const verb=method.toUpperCase();
  for(let attempt=1;attempt<=2;attempt++){
    const r=await fetch(url,{method:verb,signal:combined,redirect:'error',credentials:'omit',
      headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    if(!r.ok){
      await r.body?.cancel();
      if(verb==='GET' && attempt===1 && r.status===503 && !r.headers.has('Retry-After')){
        await new Promise(resolve=>setTimeout(resolve,50)); continue;
      }
      throw Object.assign(new Error('HTTP '+r.status),{status:r.status,requestId:r.headers.get('X-Request-Id')});
    }
    if(r.status===204)return null;
    if(r.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')throw new TypeError('Expected JSON');
    return await r.json();
  }
}
