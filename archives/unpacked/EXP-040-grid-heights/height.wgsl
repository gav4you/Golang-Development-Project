// Draft decode for storage bindings. Only 1025x1025 and 32x32 blocks.
@group(0) @binding(0) var<storage,read> words: array<u32>;
fn position(i:u32) -> vec3f {
 let x=i%1025u;
 let z=i/1025u;
 let anchor=bitcast<i32>(words[525313u+33u*(z/32u)+x/32u]);
 let delta=extractBits(bitcast<i32>(words[i/2u]),16u*(i%2u),16u);
 return vec3f(f32(x)/1024.0,f32(anchor+delta)/1048576.0,f32(z)/1024.0);
}
