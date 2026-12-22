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
#ifdef DESKTOP
extern U eglBindAPI(U);
extern void glProvokingVertex(U),glGenVertexArrays(int,U*),glBindVertexArray(U);
#define HEADER "#version 430 core\n"
#else
#define HEADER "#version 320 es\n"
#endif
void setup(void){
 P d=eglGetDisplay(NULL),c=NULL; int a,b,n=0;
 CHECK(eglInitialize(d,&a,&b));
 int cfg[]={0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038};
#ifdef DESKTOP
 CHECK(eglBindAPI(0x30A2));cfg[3]=8;
#endif
 CHECK(eglChooseConfig(d,cfg,&c,1,&n)&&n==1);
#ifdef DESKTOP
 P ctx=eglCreateContext(d,c,NULL,(int[]){0x3098,4,0x30FB,3,0x30FD,1,0x3038});
#else
 P ctx=eglCreateContext(d,c,NULL,(int[]){0x3098,3,0x3038});
#endif
 P surf=eglCreatePbufferSurface(d,c,(int[]){0x3057,W,0x3056,H,0x3038});
 CHECK(ctx && surf && eglMakeCurrent(d,surf,surf,ctx));
#ifdef DESKTOP
 U vao;glGenVertexArrays(1,&vao);glBindVertexArray(vao);
 #ifdef FIRST
 glProvokingVertex(0x8E4D);
 #else
 glProvokingVertex(0x8E4E);
 #endif
 int selected=0;glGetIntegerv(0x8E4F,&selected);fprintf(stderr,"provoking=%x\n",selected);
#endif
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
static U idx[6*1024*1024];
static U p;
static void put(const char *key,U x){
 int l=glGetUniformLocation(p,key);
 if(l>=0)glUniform1ui(l,x);
}
static void emit(const char* path){
 glReadPixels(0,0,W,H,0x1908,0x1401,pixels);CHECK(glGetError()==0);
 FILE *fp=fopen(path,"wb");CHECK(fp&&fwrite(pixels,1,sizeof pixels,fp)==sizeof pixels);fclose(fp);
}
// The list and the strip are independently assembled. Every row is an instance
// except for the indexed reference, whose order defines the global face numbers.
static void draw(const char *path,U mode,U tiled,U warp,U usePID){
 glClear(0x4000);put("mode",mode);put("warp",warp);
 if(mode==0) glDrawElements(TRI,6*1024*1024,U32,0);
 else{
  // Intentionally awkward boundaries. Last tiles are just one cell wide and high.
  U ys[]={0,7,321,1023,1024},xs[]={0,1,513,917,1023,1024};
  for(U i=0;i<(tiled?4u:1u);i++)for(U j=0;j<(tiled?5u:1u);j++){
   U rows=tiled?ys[i+1]-ys[i]:1024,cols=tiled?xs[j+1]-xs[j]:1024;
   put("row0",ys[i]);put("col0",xs[j]);
   glDrawArraysInstanced(mode==5?TRI:STRIP,0,mode==5?6*cols:2*(cols+1),rows);
  }
 }
 CHECK(usePID || mode==5 || mode==6 || mode==7);
 emit(path);
}
static void create(int pid){
 p=glCreateProgram();
 shader(p,0x8B31,
 HEADER "precision highp float;precision highp int;\n"
 "layout(std430,binding=0) readonly buffer Mesh{float a[];};"
 "uniform uint row0,col0,mode,warp;flat out uint tag;"
 "void main(){uint k=uint(gl_VertexID),r=uint(gl_InstanceID)+row0,id=k;tag=0u;"
 "if(mode==5u){"
 " uint c=col0+k/6u;uint d=k%6u;id=r*1025u+c;"
 " if(d==1u||d==4u||d==5u)id+=1025u;if(d==2u||d==3u||d==5u)id++;"
 " tag=2048u*r+2u*c+d/3u;"
 "}else if(mode!=0u){"
 " id=(r+(k&1u))*1025u+col0+(k>>1u);"
 " if(mode==1u)tag=2048u*r+2u*col0;"
 " if(mode==3u)tag=2048u*uint(gl_InstanceID);"
 " if(mode==4u)tag=id;"
 " if(mode==7u)tag=2048u*r+2u*col0+k;"
 " if(mode==6u)tag=2048u*r+2u*col0+k-2u;"
 "}"
 "vec3 v=vec3(a[3u*id],a[3u*id+1u],a[3u*id+2u]);"
 "vec2 xy=v.xz*2.-1.;float w=1.;"
 "if(warp==1u){w=1.0+0.29*xy.y;xy=vec2(1.18*xy.x+.12*xy.y,xy.y*1.08+v.y*.14);}"
 "gl_Position=vec4(xy,0,w);}");
 const char *frag[2]={
 HEADER "precision highp float;precision highp int;flat in uint tag;out vec4 color;"
 "void main(){uint i=tag+1u;color=vec4(i&255u,(i>>8u)&255u,(i>>16u)&255u,255u)/255.;}",
 HEADER "precision highp float;precision highp int;flat in uint tag;uniform uint mode;out vec4 color;"
 "void main(){uint i=tag+1u;if(mode!=4u)i+=uint(gl_PrimitiveID);color=vec4(i&255u,(i>>8u)&255u,(i>>16u)&255u,255u)/255.;}"};
 shader(p,0x8B30,frag[pid]);link_program(p);glUseProgram(p);
}
int main(void){
 setup();CHECK(fread(xyz,12,N,stdin)==N);
 glDisable(0x0BD0);glEnable(0x0B44);glFrontFace(0x0900);glViewport(0,0,W,H);
 U b[2];glGenBuffers(2,b);glBindBuffer(SSBO,b[0]);glBufferData(SSBO,sizeof xyz,xyz,0x88E4);
 glBindBufferBase(SSBO,0,b[0]);glBindBuffer(EB,b[1]);
 U i=0;
 for(U r=0;r<1024;r++)for(U c=0;c<1024;c++){
  U x=r*1025+c,y=x+1025;
  idx[i++]=x;idx[i++]=y;idx[i++]=x+1;idx[i++]=x+1;idx[i++]=y;idx[i++]=y+1;
 }
 glBufferData(EB,sizeof idx,idx,0x88E4);
 create(1);
 draw("reference",0,0,0,1);draw("strip",1,0,0,1);
 draw("local",2,0,0,1);draw("tiles",1,1,0,1);draw("reset",3,1,0,1);
 draw("vertex",4,0,0,1);
 draw("warpref",0,0,1,1);draw("warpstrip",1,1,1,1);
 create(0);
 draw("face",5,1,0,0);draw("warpface",5,1,1,0);
 draw("first",7,1,0,0);
 draw("last",6,1,0,0);draw("warplast",6,1,1,0);
 return 0;
}
