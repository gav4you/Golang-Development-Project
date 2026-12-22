import {ranges} from './layout.mjs';
const start=document.getElementById('start'),report=document.getElementById('report');
const width=1025,N=width*width,cap=262144;
const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
function split(bytes,step){const chunks=[];for(let offset=0;offset<bytes;offset+=step)chunks.push({offset,size:Math.min(step,bytes-offset)});return chunks}
const renderCode=`
struct Out { @builtin(position) p:vec4f, @location(0) @interpolate(flat) value:vec4u }
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) xyz:vec3f)->Out {
 let xy=vec2f(f32(i%1025u), f32(i/1025u));
 let clip=(xy+vec2f(0.5))*vec2f(2.0/1025.0,-2.0/1025.0)+vec2f(-1,1);
 return Out(vec4f(clip,0,1), vec4u(bitcast<vec3u>(xyz),i+1u));
}
@fragment fn fs(payload:Out)->@location(0) vec4u {return payload.value;}`;
function computeCode(vec){
 return `struct Triple { x:f32, y:f32, z:f32 }
 @group(0) @binding(0) var<storage, read_write> data:array<${vec?'vec3f':'Triple'}>;
 @compute @workgroup_size(64) fn update(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&data)){return;}
  let v=data[i];
  data[i]=${vec?'v.yzx':'Triple(v.y,v.z,v.x)'};
 }`;
}
async function arm(device,source,name){
 const padded=name==='padded',vec=padded||name==='wrongVec3',stride=padded?16:12;
 const host=padded?new Uint32Array(N*4):source;
 if(padded)for(let i=0;i<N;i++)host.set(source.subarray(i*3,i*3+3),i*4);
 const length=host.byteLength;
 const chunks=name==='aligned'?ranges(length,stride,cap,4096,device.limits.minStorageBufferOffsetAlignment):
  split(length,['wrongVec3','full'].includes(name)?length:cap);
 const groups=name==='reassembled'?[{offset:0,size:length}]:chunks;
 const pitch=Math.ceil(width*16/256)*256;
 device.pushErrorScope('validation');
 const buf=device.createBuffer({size:length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.VERTEX|GPUBufferUsage.STORAGE});
 const tex=device.createTexture({size:[width,width],format:'rgba32uint',usage:GPUTextureUsage.COPY_SRC|GPUTextureUsage.RENDER_ATTACHMENT});
 const read=device.createBuffer({size:pitch*width,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
 try{
  for(const {offset,size} of chunks)device.queue.writeBuffer(buf,offset,host.buffer,offset,size);
  const cp=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code:computeCode(vec)}),entryPoint:'update'}});
  const mod=device.createShaderModule({code:renderCode});
  const rp=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:mod,entryPoint:'vs',buffers:[{arrayStride:stride,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}]},
   primitive:{topology:'point-list'},fragment:{module:mod,entryPoint:'fs',targets:[{format:'rgba32uint'}]}});
  const enc=device.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(cp);
  for(const {offset,size} of groups){
   const bg=device.createBindGroup({layout:cp.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:buf,offset,size}}]});
   pass.setBindGroup(0,bg);pass.dispatchWorkgroups(Math.ceil(Math.floor(size/(vec?16:12))/64));
  }
  pass.end();
  const render=enc.beginRenderPass({colorAttachments:[{view:tex.createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]});
  render.setPipeline(rp);render.setVertexBuffer(0,buf);render.draw(N);render.end();
  enc.copyTextureToBuffer({texture:tex},{buffer:read,bytesPerRow:pitch},[width,width]);
  device.queue.submit([enc.finish()]);
  const error=await device.popErrorScope();if(error)throw error;
  await read.mapAsync(GPUMapMode.READ);
  const seen=new Uint32Array(read.getMappedRange());let mismatches=0,coverageErrors=0,signedZeros=0;
  for(let i=0;i<N;i++){
   const at=Math.floor(i/width)*(pitch/4)+i%width*4;
   if(seen[at+3]!==i+1)coverageErrors++;
   let wrong=false;
   for(let j=0;j<3;j++){
    const x=seen[at+j],y=source[3*i+(j+1)%3];
    if(x!==y){if(((x|y)&0x7fffffff)===0)signedZeros++;else wrong=true}
   }
   if(wrong)mismatches++;
  }
  read.unmap();
  return {name,uploads:chunks.length,dispatches:groups.length,mismatches,coverageErrors,signedZeros};
 }finally{read.destroy();tex.destroy();buf.destroy()}
}
start.disabled=false;report.textContent='Ready';
start.onclick=async()=>{
 let device;start.disabled=true;
 const data={browser:navigator.userAgent,rows:[],errors:[]};
 try{
  const file=document.getElementById('data').files[0];
  if(file?.size!==N*12)throw Error('Expected original mesh position bytes');
  const input=await file.arrayBuffer();
  if(await sha(input)!=='6e401c516a8f141f075b6ad688f2e411643d1473c5d68d81f1be65abaa0e1755')throw Error('Input hash differs');
  const adapter=await navigator.gpu?.requestAdapter();if(!adapter)throw Error('No WebGPU adapter');
  device=await adapter.requestDevice();
  device.addEventListener('uncapturederror',e=>data.errors.push(e.error.message));
  data.alignment=device.limits.minStorageBufferOffsetAlignment;
  for(const mode of ['full','padded','aligned','reassembled','restart','wrongVec3']){
   report.textContent='Running '+mode;data.rows.push(await arm(device,new Uint32Array(input),mode));
  }
 }catch(e){data.errors.push(String(e))}
 finally{device?.destroy();report.textContent=JSON.stringify(data,null,2)}
};
