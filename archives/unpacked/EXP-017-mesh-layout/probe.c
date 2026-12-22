#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdint.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
// Minimal ABI declarations for Mesa EGL and GLES, without SDK headers.
typedef void *P;
typedef unsigned U;
extern P eglGetDisplay(P),eglCreateContext(P,P,P,const int*),eglCreatePbufferSurface(P,P,const int*);
extern U eglInitialize(P,int*,int*),eglChooseConfig(P,const int*,P*,int,int*),eglMakeCurrent(P,P,P,P),eglGetError(void);
extern const char *glGetString(U);
extern U glGetError(void),glCreateShader(U),glCreateProgram(void);
extern int glGetUniformLocation(U,const char*);
extern void glShaderSource(U,int,const char*const*,const int*),glCompileShader(U),glGetShaderiv(U,U,int*),glGetShaderInfoLog(U,int,int*,char*),glAttachShader(U,U),glLinkProgram(U),glGetProgramiv(U,U,int*),glUseProgram(U),glUniform2f(int,float,float),glUniform1f(int,float),glGenBuffers(int,U*),glBindBuffer(U,U),glBufferData(U,intptr_t,const void*,U),glVertexAttribPointer(U,int,U,unsigned char,int,const void*),glEnableVertexAttribArray(U),glViewport(int,int,int,int),glClear(U),glEnable(U),glDrawElements(U,int,U,const void*),glFinish(void),glReadPixels(int,int,int,int,U,U,void*);
#define CHECK(x) do{if(!(x)){fprintf(stderr,"failure line %d EGL %x GL %x\n",__LINE__,eglGetError(),glGetError());exit(1);}}while(0)
enum{W=16,H=16,N=1050625, SSBO=0x90D2, TF=0x8C8E, AB=0x8892};
extern void glBindBufferRange(U,U,U,intptr_t,intptr_t),glBindBufferBase(U,U,U),glDispatchCompute(U,U,U),glMemoryBarrier(U),glUniform1ui(int,U),glGetIntegerv(U,int*),glDeleteBuffers(int,const U*),glDrawArrays(U,int,int),glBeginTransformFeedback(U),glEndTransformFeedback(void),glTransformFeedbackVaryings(U,int,const char*const*,U),glGetProgramInfoLog(U,int,int*,char*),glBufferSubData(U,intptr_t,intptr_t,const void*);
extern void *glMapBufferRange(U,intptr_t,intptr_t,U);
extern unsigned char glUnmapBuffer(U);
void shader(U p,U type,const char *src){
 U s=glCreateShader(type);glShaderSource(s,1,&src,NULL);glCompileShader(s);int ok=0;glGetShaderiv(s,0x8B81,&ok);
 if(!ok){char msg[1024];glGetShaderInfoLog(s,1024,NULL,msg);fprintf(stderr,"%s\n",msg);exit(1);} glAttachShader(p,s);
}
void setup(void){
 P d=eglGetDisplay(NULL),c=NULL; int a,b,n=0;
 CHECK(eglInitialize(d,&a,&b));
 int cfg[]={0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038};
 CHECK(eglChooseConfig(d,cfg,&c,1,&n)&&n==1);
 P ctx=eglCreateContext(d,c,NULL,(int[]){0x3098,3,0x3038});
 P surf=eglCreatePbufferSurface(d,c,(int[]){0x3057,W,0x3056,H,0x3038});
 CHECK(ctx && surf && eglMakeCurrent(d,surf,surf,ctx));
 fprintf(stderr,"%s | %s\n",glGetString(0x1F01),glGetString(0x1F02));
}
static void link_program(U p){
 int ok=0;glLinkProgram(p);glGetProgramiv(p,0x8B82,&ok);
 if(!ok){char err[2048];glGetProgramInfoLog(p,2048,NULL,err);fprintf(stderr,"%s\n",err);exit(1);}
}
static U compute(int vector){
 const char *body=vector?
 "layout(std430,binding=0) buffer B{vec3 data[];};\n"
 "void main(){uint i=gl_GlobalInvocationID.x;if(i>=records)return;vec3 p=data[i];data[i]=p.yzx;}":
 "struct Triple {float x;float y;float z;};layout(std430,binding=0) buffer B{Triple data[];};\n"
 "void main(){uint i=gl_GlobalInvocationID.x;if(i>=records)return;Triple p=data[i];data[i]=Triple(p.y,p.z,p.x);}";
 char src[1024];
 snprintf(src,sizeof src,"#version 310 es\nprecision highp float;precision highp int;layout(local_size_x=64) in;uniform uint records;\n%s",body);
 U p=glCreateProgram();shader(p,0x91B9,src);link_program(p);return p;
}
static U fetcher(void){
 U p=glCreateProgram();
 shader(p,0x8B31,"#version 310 es\nprecision highp float;layout(location=0) in vec3 pos;out vec3 seen;void main(){seen=pos;gl_Position=vec4(0,0,0,1);}");
 shader(p,0x8B30,"#version 310 es\nprecision highp float;out vec4 col;void main(){col=vec4(1);}");
 const char *varyings[]={"seen"};glTransformFeedbackVaryings(p,1,varyings,0x8C8C);
 link_program(p);return p;
}
static unsigned char packed[N*12],padded[N*16];
int main(void){
 setup();
 CHECK(fread(packed,12,N,stdin)==N && getchar()==EOF);
 memset(padded,0x25,sizeof padded);
 for(int i=0;i<N;i++)memcpy(padded+i*16,packed+i*12,12);
 int alignment=0;glGetIntegerv(0x90DF,&alignment);CHECK(alignment>0);
 fprintf(stderr,"GL_SHADER_STORAGE_BUFFER_OFFSET_ALIGNMENT=%d\n",alignment);
 U scalar=compute(0),vector=compute(1),vertex=fetcher();
 struct Arm{const char *name;int stride,step,chunk,assemble;};
 struct Arm arms[]={
 {"wrongVec3",12,16,0,0},{"padded",16,16,262144,0},{"full",12,12,0,0},
 {"restart",12,12,262144,0},{"aligned",12,12,258048,0},{"reassembled",12,12,262144,1}};
 puts("arm,bytes,uploads,dispatches,records");
 for(U a=0;a<sizeof arms/sizeof arms[0];a++){
  struct Arm t=arms[a];int len=N*t.stride,chunk=t.chunk?t.chunk:len;
  unsigned char *src=t.stride==12?packed:padded;
  U buf[2];glGenBuffers(2,buf);glBindBuffer(SSBO,buf[0]);glBufferData(SSBO,len,NULL,0x88E8);
  int uploads=0,dispatches=0,processed=0;
  for(int off=0;off<len;off+=chunk){
   int n=len-off<chunk?len-off:chunk;
   glBufferSubData(SSBO,off,n,src+off);uploads++;
  }
  U prog=t.step==12?scalar:vector;glUseProgram(prog);
  int loc=glGetUniformLocation(prog,"records");CHECK(loc>=0);
  int range=t.assemble?len:chunk;
  for(int off=0;off<len;off+=range){
   int n=len-off<range?len-off:range;
   CHECK(off%alignment==0);int records=n/t.step;
   CHECK(records>0 && (records+63)/64<=65535);
   glBindBufferRange(SSBO,0,buf[0],off,n);glUniform1ui(loc,records);
   glDispatchCompute((records+63)/64,1,1);dispatches++;processed+=records;
   CHECK(glGetError()==0);
  }
  glMemoryBarrier(0xFFFFFFFFu);glBindBufferBase(SSBO,0,0);
  glUseProgram(vertex);glBindBuffer(AB,buf[0]);glVertexAttribPointer(0,3,0x1406,0,t.stride,NULL);glEnableVertexAttribArray(0);
  glBindBuffer(TF,buf[1]);glBufferData(TF,N*12,NULL,0x88E1);glBindBufferBase(TF,0,buf[1]);
  glEnable(0x8C89);glBeginTransformFeedback(0);glDrawArrays(0,0,N);glEndTransformFeedback();glFinish();CHECK(glGetError()==0);
  void *out=glMapBufferRange(TF,0,N*12,1);CHECK(out!=NULL);
  char path[80];snprintf(path,sizeof path,"%s.bin",t.name);FILE *f=fopen(path,"wb");
  CHECK(f && fwrite(out,12,N,f)==N && fclose(f)==0);
  CHECK(glUnmapBuffer(TF));glBindBufferBase(TF,0,0);glDeleteBuffers(2,buf);CHECK(!glGetError());
  printf("%s,%d,%d,%d,%d\n",t.name,len,uploads,dispatches,processed);
 }
}
