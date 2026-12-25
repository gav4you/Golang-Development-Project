// Client timestamps must share a monotonic origin. Server clocks need separate calibration.
export function cadence(events,{first=25,period=100,count=40}={}){
 const require=x=>{if(!x)throw Error('incomplete or inconsistent read schedule')};
 require(Number.isFinite(first)&&first>=0&&Number.isFinite(period)&&period>0&&Number.isSafeInteger(count)&&count>1);
 require(Array.isArray(events)&&events.length===count);
 const seen=new Set(),bins=new Map(),wait=[],call=[],total=[],late=[];
 for(const {k,due,dispatch,end} of events){
  require(Number.isSafeInteger(k)&&k>=0&&k<count&&!seen.has(k));
  require([due,dispatch,end].every(Number.isFinite)&&due===first+k*period&&due<=dispatch&&dispatch<=end);
  seen.add(k);
  const j=Math.floor(dispatch/period);
  if(j<count)bins.set(j,1+(bins.get(j)??0));
  wait.push(dispatch-due);call.push(end-dispatch);total.push(end-due);
  if(dispatch>=due+period)late.push(k);
 }
 const p95=a=>a.sort((x,y)=>x-y)[Math.ceil(0.95*count)-1];
 return {late:late.sort((a,b)=>a-b),empty:count-bins.size,peak:Math.max(0,...bins.values()),launchP95:p95(wait),callP95:p95(call),dueToResultP95:p95(total)};
}
