import {client} from './verified.mjs'
// One shared instance per application. Allocate by operation, not by arbitrary user input.
export function isolated(){
 const cue=client({capacity:3208,maxActive:1,maxQueue:1})
 const json=client({capacity:1045368,maxActive:3,maxQueue:3})
 return {
  cues:(url,descriptor)=>cue.read(url,{...descriptor,type:'cue',bytes:3208}),
  json:(url,descriptor)=>json.read(url,{...descriptor,type:'json'}),
  stats:()=>({json:json.stats(),cue:cue.stats()})
 }
}
