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
enum{W=2048,H=2048,N=1050625, SSBO=0x90D2, TF=0x8C8E, AB=0x8892};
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
extern void glDisableVertexAttribArray(U),glDrawArraysInstanced(U,int,int,int),glDrawElementsInstanced(U,int,U,const void*,int),glDisable(U),glFrontFace(U);
enum{EB=0x8893,TRI=4,STRIP=5,U16=0x1403,U32=0x1405,RESTART=0x8D69};
static float xyz[N*3];
static unsigned char pixels[W*H*4];
static U full[6*1024*1024],p;
static uint16_t strip[2051*255];
static void set(const char *key,U x){int l=glGetUniformLocation(p,key);CHECK(l>=0);glUniform1ui(l,x);}
static void start(U mode,U width){
 glClear(0x4000);set("mode",mode);set("cols",width);set("base",0);
 glVertexAttribPointer(0,3,0x1406,0,12,0);glViewport(0,0,2*(width-1),2*(width-1));
}
static void save(const char *path,int w){
 int s=2*(w-1);glReadPixels(0,0,s,s,0x1908,0x1401,pixels);CHECK(glGetError()==0);
 FILE *fp=fopen(path,"wb");CHECK(fp && fwrite(pixels,4,s*s,fp)==(size_t)(s*s));fclose(fp);
}
static int count(int w,int rows){return (2*w+1)*rows-1;}
static void upload(int w,int rows){
 int i=0;
 for(int r=0;r<rows;r++){
  if(r)strip[i++]=65535;
  for(int c=0;c<w;c++){strip[i++]=r*w+c;strip[i++]=(r+1)*w+c;}
 }
 CHECK(i==count(w,rows));
 glBufferData(EB,2*i,strip,0x88E4);
}
int main(void){
 setup();CHECK(fread(xyz,12,N,stdin)==N);
 p=glCreateProgram();
 shader(p,0x8B31,
 "#version 310 es\nprecision highp float;precision highp int;\n"
 "layout(location=0) in vec3 pos;layout(std430,binding=0) readonly buffer Mesh{float a[];};"
 "uniform uint base,mode,cols;flat out uint id;flat out uint h;"
 "void main(){uint k=uint(gl_VertexID);id=k+base;"
 "if(mode==1u)id=k+uint(gl_InstanceID)*cols;"
 "if(mode==2u)id=(k>>1u)+(uint(gl_InstanceID)+(k&1u))*cols;"
 "vec3 v=pos;if(mode==1u||mode==2u)v=vec3(a[3u*id],a[3u*id+1u],a[3u*id+2u]);"
 "vec2 xy=v.xz;if(mode==3u)xy=vec2(id%cols,id/cols)/float(cols-1u);"
 "h=floatBitsToUint(v.y)&255u;gl_Position=vec4(xy*2.-1.,0,1);}");
 shader(p,0x8B30,
 "#version 310 es\nprecision highp float;precision highp int;flat in uint id;flat in uint h;out vec4 color;"
 "void main(){uint i=id+1u;color=vec4(i&255u,(i>>8u)&255u,i>>16u,h)/255.;}");
 link_program(p);glUseProgram(p);glDisable(0x0BD0);glEnable(0x0B44);glFrontFace(0x0900);
 U b[2];glGenBuffers(2,b);glBindBuffer(AB,b[0]);glBufferData(AB,sizeof xyz,xyz,0x88E4);
 glBindBufferBase(SSBO,0,b[0]);glBindBuffer(EB,b[1]);glEnableVertexAttribArray(0);
 int i=0;
 for(int r=0;r<1024;r++)for(int c=0;c<1024;c++){
  U x=r*1025+c,y=x+1025;
  full[i++]=x;full[i++]=y;full[i++]=x+1;full[i++]=x+1;full[i++]=y;full[i++]=y+1;
 }
 start(0,1025);glBufferData(EB,sizeof full,full,0x88E4);glDrawElements(TRI,i,U32,0);save("list",1025);
 glEnable(RESTART);upload(1025,62);
 for(int fix=0;fix<=1;fix++){
  start(0,1025);
  for(int r=0;r<1024;r+=62){
   int n=(1024-r<62?1024-r:62);
   glVertexAttribPointer(0,3,0x1406,0,12,(const void*)((intptr_t)12*1025*r));
   set("base",fix*r*1025);glDrawElements(STRIP,count(1025,n),U16,0);
  }
  save(fix?"rebased":"local",1025);
 }
 glDisableVertexAttribArray(0);glDisable(RESTART);upload(1025,1);start(1,1025);
 glDrawElementsInstanced(STRIP,2050,U16,0,1024);save("row",1025);
 start(2,1025);glBindBuffer(EB,0);glDrawArraysInstanced(STRIP,0,2050,1024);save("procedural",1025);
 glEnableVertexAttribArray(0);glBindBuffer(EB,b[1]);upload(256,255);
 start(3,256);glEnable(RESTART);glDrawElements(STRIP,count(256,255),U16,0);save("sentinel",256);
 start(3,256);glDrawElements(STRIP,count(256,254),U16,0);
 set("base",254*256);glVertexAttribPointer(0,3,0x1406,0,12,(const void*)((intptr_t)12*254*256));
 glDrawElements(STRIP,count(256,1),U16,0);save("split",256);
 return 0;
}
