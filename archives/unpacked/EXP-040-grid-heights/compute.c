#include "mesa.h"
static uint32_t src[3*N],result[3*N];
int main(int argc,char**argv){
 CHECK(argc==2);
 int mode=atoi(argv[1]);CHECK(mode>=0&&mode<=5);
 int words=mode==0?N*3:mode==1?N:(N+1)/2+(mode==4?65*65:mode==5?33*33:0);
 CHECK(fread(src,4,words,stdin)==(size_t)words&&getchar()==EOF);
 setup();
 U p=glCreateProgram();
 shader(p,0x91B9,HEADER
 "precision highp int;precision highp float;\n"
 "layout(local_size_x=128) in;\n"
 "layout(std430,binding=0) readonly buffer A{uint a[];};\n"
 "layout(std430,binding=1) writeonly buffer B{uint b[];};\n"
 "uniform uint mode;\n"
 "void main(){uint i=gl_GlobalInvocationID.x;if(i>=1050625u)return;uint k=3u*i;\n"
 "if(mode==0u){b[k]=a[k];b[k+1u]=a[k+1u];b[k+2u]=a[k+2u];return;}\n"
 "b[k]=floatBitsToUint(float(i%1025u)/1024.0);b[k+2u]=floatBitsToUint(float(i/1025u)/1024.0);\n"
 "if(mode==1u){b[k+1u]=a[i];return;}\n"
 "uint v=a[i/2u];uint lane=i&1u;\n"
 "if(mode>=4u){uint tile=mode==4u?16u:32u;uint cols=1024u/tile+1u;uint base=525313u+(i/1025u/tile)*cols+(i%1025u)/tile;"
 "int q=int(a[base])+bitfieldExtract(int(v),int(16u*lane),16);b[k+1u]=floatBitsToUint(float(q)/1048576.0);return;}"
 "float height=mode==2u?unpackHalf2x16(v)[lane]:float(bitfieldExtract(int(v),int(16u*lane),16))/524288.0;\n"
 "b[k+1u]=floatBitsToUint(height);}");
 link_program(p);glUseProgram(p);
 glUniform1ui(glGetUniformLocation(p,"mode"),mode);
 U buf[2];glGenBuffers(2,buf);
 glBindBuffer(SSBO,buf[0]);glBufferData(SSBO,4*words,src,0x88E4);glBindBufferBase(SSBO,0,buf[0]);
 glBindBuffer(SSBO,buf[1]);glBufferData(SSBO,sizeof result,NULL,0x88E8);glBindBufferBase(SSBO,1,buf[1]);
 glDispatchCompute((N+127)/128,1,1);glMemoryBarrier(0x200);glFinish();
 CHECK(glGetError()==0);P data=glMapBufferRange(SSBO,0,sizeof result,1);CHECK(data);
 memcpy(result,data,sizeof result);CHECK(glUnmapBuffer(SSBO));CHECK(glGetError()==0);
 CHECK(fwrite(result,1,sizeof result,stdout)==sizeof result);
}
