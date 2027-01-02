// Standalone lab probe, no dependencies. Never require an optional feature for fallback.
const side=2048, size=side*side*4
const sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),b=>b.toString(16).padStart(2,'0')).join('')
function shader(mode){
 const pid=mode==='strip'||mode==='local',list=mode==='face'
 return (pid?'enable primitive_index;\n':'')+`
struct Point { x:f32, y:f32, z:f32 }
struct V { @builtin(position) p:vec4f, @location(0) @interpolate(flat) tag:u32 }
@group(0) @binding(0) var<storage,read> grid:array<Point>;
@group(0) @binding(1) var<uniform> tile:vec4u;
@vertex fn vs(@builtin(vertex_index) k:u32, @builtin(instance_index) row:u32)->V{
 let r=row+tile.y;
 ${list?`let c=tile.x+k/6u;
 let d=k%6u;
 let id=r*1025u+c+array<u32,6>(0u,1025u,1u,1u,1025u,1026u)[d];
 let tag=r*2048u+2u*c+d/3u;`:`let id=(r+(k&1u))*1025u+tile.x+k/2u;
 let tag=${mode==='local'?'0u':'r*2048u+2u*tile.x'};`}
 let v=grid[id];
 var xy=vec2f(v.x,v.z)*2.0-1.0;
 var w=1.0;
 if(tile.z==1u){w=1.0+0.29*xy.y;xy=vec2f(1.18*xy.x+0.12*xy.y,xy.y*1.08+v.y*0.14);}
 return V(vec4f(xy,0.0,w),tag);
}
@fragment fn fs(v:V${pid?', @builtin(primitive_index) faceID:u32':''})->@location(0) vec4u{
 let i=v.tag+1u${pid?'+faceID':''};
 return vec4u(i&255u,(i>>8u)&255u,(i>>16u)&255u,255u);
}`
}
async function run(){
 if(!navigator.gpu)throw Error('WebGPU unavailable')
 const a=await navigator.gpu.requestAdapter()
 if(!a)throw Error('No adapter')
 const supported=a.features.has('primitive-index')
 const pos=await (await fetch('./positions.bin',{cache:'no-store'})).arrayBuffer()
 if(await sha(pos)!=='6e401c516a8f141f075b6ad688f2e411643d1473c5d68d81f1be65abaa0e1755')throw Error('Unexpected grid')
 const errors=[],results=[],ref=[]
 {
  const d=await a.requestDevice({requiredFeatures:supported?['primitive-index']:[]})
  try{
   d.onuncapturederror=e=>errors.push(e.error.message)
   d.pushErrorScope('validation')
   function upload(data,usage){
    const buffer=d.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST})
    d.queue.writeBuffer(buffer,0,data);return buffer
   }
   const xyz=upload(pos,GPUBufferUsage.STORAGE)
   const target=d.createTexture({size:[side,side],format:'rgba8uint',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
   const staging=d.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
   for(const mode of (supported?['face','strip','local']:['face'])){
    const module=d.createShaderModule({code:shader(mode)})
    const pipeline=await d.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format:'rgba8uint'}]},primitive:{topology:mode==='face'?'triangle-list':'triangle-strip',frontFace:'cw',cullMode:'back'}})
    for(const warp of [0,1]){
     const enc=d.createCommandEncoder()
     const pass=enc.beginRenderPass({colorAttachments:[{view:target.createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
     pass.setPipeline(pipeline)
     const xs=[0,1,513,917,1023,1024],ys=[0,7,321,1023,1024]
     for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const u=upload(new Uint32Array([xs[j],ys[i],warp,0]),GPUBufferUsage.UNIFORM)
      pass.setBindGroup(0,d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:xyz}},{binding:1,resource:{buffer:u}}]}))
      const w=xs[j+1]-xs[j]
      pass.draw(mode==='face'?6*w:2*(w+1),ys[i+1]-ys[i])
     }
     pass.end()
     enc.copyTextureToBuffer({texture:target},{buffer:staging,bytesPerRow:side*4},[side,side])
     d.queue.submit([enc.finish()]);await staging.mapAsync(GPUMapMode.READ)
     const p=new Uint32Array(staging.getMappedRange().slice(0));staging.unmap()
     if(mode==='face')ref[warp]=p
     let covered=0,diff=0,wrong=0
     for(let j=0;j<p.length;j++){if(p[j]>>>24)covered++;if(p[j]!==ref[warp][j])diff++}
     // Readback begins at the top. Only test interior samples against the CPU.
     if(!warp)for(let y=0;y<side;y++)for(let x=y%2;x<side;x+=2){
      if((p[(side-1-y)*side+x]&0xffffff)!==Math.floor(y/2)*side+x+1)wrong++
     }
     results.push({mode,warp,covered,diff,wrongInterior:warp?null:wrong,sha256:await sha(p)})
     if(!covered||(!warp&&covered!==side*side))errors.push('coverage '+mode)
     if(mode==='local'?(!diff||(!warp&&!wrong)):(diff||wrong))errors.push('unexpected IDs '+mode)
    }
   }
   const e=await d.popErrorScope();if(e)errors.push(e.message)
  }finally{d.destroy()}
 }
 return {browser:navigator.userAgent,adapter:a.info?.description,strip:supported?'attempted':'skipped',results,errors}
}
const button=document.querySelector('button'),out=document.querySelector('pre')
button.onclick=async()=>{button.disabled=true;try{out.textContent=JSON.stringify(await run(),null,2)}catch(e){out.textContent=String(e)}finally{button.disabled=false}}
