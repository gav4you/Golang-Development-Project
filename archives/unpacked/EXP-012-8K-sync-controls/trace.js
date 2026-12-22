'use strict';
const el=id=>document.getElementById(id);
for (const name of ['aligned','within','early','late','cancel','boundary','extra','missing'])el('clip').add(new Option(name,name));
let data=null;
el('save').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 a.download='EXP-012-'+data.clip+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
el('start').onclick=()=>{
 const v=document.createElement('video');v.playsInline=true;v.volume=0.15;
 el('screen').replaceChildren(v);
 const trace=data={clip:el('clip').value,date:new Date().toISOString(),browser:navigator.userAgent,events:[],callbacks:[],hasFrameCallback:!!v.requestVideoFrameCallback,hasQuality:!!v.getVideoPlaybackQuality};
 el('start').disabled=el('save').disabled=el('clip').disabled=true;
 el('status').textContent='Recording…';
 const controller=new AbortController(),opts={signal:controller.signal};
 const record=event=>{
  const quality=v.getVideoPlaybackQuality?.();
  trace.events.push({event,now:performance.now(),time:v.currentTime,visibility:document.visibilityState,
    width:v.videoWidth,height:v.videoHeight,total:quality?.totalVideoFrames??null,dropped:quality?.droppedVideoFrames??null});
 };
 let frameId,done=false;
 const finish=reason=>{
  if(done)return;done=true;
  clearTimeout(timer);controller.abort();if(frameId!==undefined)v.cancelVideoFrameCallback(frameId);
  record(reason);trace.reason=reason;v.pause();
  el('status').textContent=reason+' • '+trace.callbacks.length+' frame callbacks. Save the trace to inspect counters. No sync verdict.';
  el('start').disabled=el('save').disabled=el('clip').disabled=false;
 };
 const timer=setTimeout(()=>finish('timeout'),15000);
 document.addEventListener('visibilitychange',()=>record('visibility'),opts);
 for(const ev of ['loadedmetadata','playing','waiting','stalled','pause','seeking','seeked','ratechange','resize'])
   v.addEventListener(ev,()=>record(ev),opts);
 v.addEventListener('ended',()=>finish('ended'),opts);
 v.addEventListener('error',()=>finish('media error '+v.error?.code),opts);
 function frame(now,m){
  if(done)return;
  const {mediaTime,presentationTime,expectedDisplayTime,presentedFrames,width,height}=m;
  trace.callbacks.push({now,mediaTime,presentationTime,expectedDisplayTime,presentedFrames,width,height});
  frameId=v.requestVideoFrameCallback(frame);
 }
 v.src='clips/'+trace.clip+'.mp4';record('start');
 if(trace.hasFrameCallback)frameId=v.requestVideoFrameCallback(frame);
 v.play().catch(e=>finish('play failed '+e.name));
};
