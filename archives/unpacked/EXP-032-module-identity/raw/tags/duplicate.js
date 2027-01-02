(function test(pair){
 const owners=new WeakMap(), seen=[]
 const collected=[]
 for(const i of [0,1,0,1])for(const j of [0,1]){
  const label='AB'[i]+j
  function tag(arr,x){
   if(!Object.isFrozen(arr)||!Object.isFrozen(arr.raw)||arr.raw[0]!=='cue:\\n'||arr[0]!=='cue:\n'||arr[1]!=='!'||x!==seen.length)throw Error('template contents')
   if(!owners.has(arr))owners.set(arr,label)
   if(!collected.includes(arr))collected.push(arr)
   return owners.get(arr)
  }
  seen.push(pair[i][j](tag,seen.length))
 }
 return {sameExports:pair[0]===pair[1],sites:collected.length,seen}
})([(function(){const module={};"use strict";module.exports=[(tag,v)=>tag`cue:\n${v}!`,(tag,v)=>tag`cue:\n${v}!`];return module.exports})(),(function(){const module={};"use strict";module.exports=[(tag,v)=>tag`cue:\n${v}!`,(tag,v)=>tag`cue:\n${v}!`];return module.exports})()])