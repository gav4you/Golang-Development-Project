const run=document.getElementById('run'), out=document.getElementById('out');
const w=1025,n=1024,side=2048;
const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
const code=`
struct Triple { x:f32,y:f32,z:f32 }
@group(0) @binding(0) var<storage,read> grid:array<Triple>;
struct Out { @builtin(position) p:vec4f, @location(0) @interpolate(flat) payload:vec4u }
@vertex fn vs(@builtin(vertex_index) k:u32,@builtin(instance_index) r:u32)->Out {
 let id=INDEX;
 let v=grid[id];
 let tag=TAG+1u;
 return Out(vec4f(v.x*2.-1.,v.z*2.-1.,0.,1.),vec4u(tag&255u,(tag>>8u)&255u,tag>>16u,bitcast<u32>(v.y)&255u));
}
@fragment fn fs(x:Out)->@location(0) vec4u {return x.payload;}`;
async function trial(){
 if(!navigator.gpu)throw Error('WebGPU unavailable');
 const a=await navigator.gpu.requestAdapter();if(!a)throw Error('No adapter');
 const pos=await (await fetch('./positions.bin',{cache:'no-store'})).arrayBuffer();
 if(pos.byteLength!==w*w*12||await sha(pos)!=='6e401c516a8f141f075b6ad688f2e411643d1473c5d68d81f1be65abaa0e1755')throw Error('Wrong positions.bin');
 const idx=new Uint32Array(n*n*6);
 for(let r=0,i=0;r<n;r++)for(let c=0;c<n;c++){
  const x=r*w+c,y=x+w;
  idx[i++]=x;idx[i++]=y;idx[i++]=x+1;idx[i++]=x+1;idx[i++]=y;idx[i++]=y+1
 }
 const d=await a.requestDevice();
 try{
 const errors=[];d.onuncapturederror=e=>errors.push(e.error.message);
 d.pushErrorScope('validation');
 function upload(data,usage){
  const b=d.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST});d.queue.writeBuffer(b,0,data);return b
 }
 const xyz=upload(pos,GPUBufferUsage.STORAGE),ix=upload(idx,GPUBufferUsage.INDEX);
 const t=d.createTexture({format:'rgba8uint',size:[side,side],usage:GPUTextureUsage.COPY_SRC|GPUTextureUsage.RENDER_ATTACHMENT});
 const b=d.createBuffer({size:4*side*side,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
 const results=[];let baseline;
 for(const mode of ['list','procedural','wrongTag']){
  const list=mode==='list';
  const module=d.createShaderModule({code:code.replace('INDEX',list?'k':'(r+(k&1u))*1025u+(k>>1u)').replace('TAG',mode==='wrongTag'?'k':'id')});
  const pipeline=await d.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},
   fragment:{module,entryPoint:'fs',targets:[{format:'rgba8uint'}]},
   primitive:{topology:list?'triangle-list':'triangle-strip',frontFace:'cw',cullMode:'back'}});
  const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:xyz}}]});
  const enc=d.createCommandEncoder(),p=enc.beginRenderPass({colorAttachments:[{view:t.createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}]});
  p.setPipeline(pipeline);p.setBindGroup(0,group);
  if(list){p.setIndexBuffer(ix,'uint32');p.drawIndexed(idx.length)}else p.draw(2050,1024);
  p.end();enc.copyTextureToBuffer({texture:t},{buffer:b,bytesPerRow:side*4},[side,side]);
  d.queue.submit([enc.finish()]);await b.mapAsync(GPUMapMode.READ);
  const pix=new Uint32Array(b.getMappedRange().slice(0));b.unmap();
  if(list)baseline=pix;
  let missing=0,idDiff=0,heightDiff=0;
  for(let i=0;i<pix.length;i++){
   if(!(pix[i]&0xffffff))missing++;
   const diff=pix[i]^baseline[i];if(diff&0xffffff)idDiff++;if(diff>>>24)heightDiff++;
  }
  results.push({mode,missing,idDiff,heightDiff,sha256:await sha(pix)});
 }
 const validation=await d.popErrorScope();
 return {browser:navigator.userAgent,adapter:a.info?.description||'unknown',results,validation:validation?.message??null,errors};
 }finally{d.destroy()}
}
run.onclick=async()=>{run.disabled=true;try{out.textContent=JSON.stringify(await trial(),null,2)}catch(e){out.textContent=String(e)}finally{run.disabled=false}};
