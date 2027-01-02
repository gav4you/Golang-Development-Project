let cues;
async function load(signal){
 if(cues===undefined){
  const r=await fetch(new URL('./@FILE@',import.meta.url),{signal,integrity:'@SRI@',redirect:'error',credentials:'omit'});
  if(!r.ok)throw Error('cue response');
  const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await r.arrayBuffer());
  signal.throwIfAborted();
  cues=s;
 }
 return ()=>{g0();return "Ready "+g1()+cues};
}
