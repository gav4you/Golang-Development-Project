#define FACTOR 4
#ifndef FACTOR
#define FACTOR 1
#endif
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
enum{N=1024,B=64,T=N/B,W=960*FACTOR,H=540*FACTOR,CP=B*B*6};
static float verts[(N+1)*(N+1)][3];

static int mode;
extern void glDrawArraysInstanced(U,int,int,int),glDrawElementsInstanced(U,int,U,const void*,int),glBindBufferBase(U,U,U);
static unsigned char pixels[1][H*W*4];
static int origin,scale,liftID;
double now(void){struct timespec t; clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec/1.e6;}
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
 U p=glCreateProgram();

 const char *layout=getenv("LAYOUT");CHECK(layout);
 mode=!strcmp(layout,"list")?0:!strcmp(layout,"row")?1:!strcmp(layout,"proc")?2:-1;CHECK(mode>=0);
 char vs[2048];snprintf(vs,sizeof vs,"#version 310 es\nprecision highp float;precision highp int;%s uniform vec2 center; uniform float zoom; uniform float lift; out vec3 color;void main(){%s gl_Position=vec4((vec2(pos.x,pos.z+pos.y*lift)-center)*zoom,pos.z-0.5,1.0);color=vec3(pos.x,0.5+pos.y*9.0,pos.z);}",
 mode?"layout(std430,binding=0) readonly buffer Mesh{float a[];};":"layout(location=0) in vec3 pos;",
 mode==0?"":mode==1?"uint q=3u*(uint(gl_VertexID)+uint(gl_InstanceID)*1025u);vec3 pos=vec3(a[q],a[q+1u],a[q+2u]);":
 "uint k=uint(gl_VertexID);uint q=3u*((k>>1u)+(uint(gl_InstanceID)+(k&1u))*1025u);vec3 pos=vec3(a[q],a[q+1u],a[q+2u]);");
 shader(p,0x8B31,vs);
 shader(p,0x8B30,"#version 310 es\nprecision highp float; in vec3 color;out vec4 frag;void main(){frag=vec4(color,1.0);}");
 glLinkProgram(p);int ok=0;glGetProgramiv(p,0x8B82,&ok);CHECK(ok);glUseProgram(p);
 liftID=glGetUniformLocation(p,"lift");CHECK(liftID>=0);origin=glGetUniformLocation(p,"center");scale=glGetUniformLocation(p,"zoom");

 FILE *f=fopen("positions.bin","rb");CHECK(f&&fread(verts,sizeof verts,1,f)==1);fclose(f);
 U buf[2];glGenBuffers(2,buf);glBindBuffer(0x8892,buf[0]);glBufferData(0x8892,sizeof verts,verts,0x88E4);
 if(!mode){
  glVertexAttribPointer(0,3,0x1406,0,0,NULL);glEnableVertexAttribArray(0);
  size_t bytes=6*N*N*sizeof(U); U *idx=malloc(bytes); CHECK(idx);int i=0;
  for(int z=0;z<N;z++)for(int x=0;x<N;x++){
   U a=z*(N+1)+x,b=a+N+1;
   U seq[]={a,b,a+1,a+1,b,b+1};memcpy(idx+i,seq,sizeof seq);i+=6;
  }
  glBindBuffer(0x8893,buf[1]);glBufferData(0x8893,bytes,idx,0x88E4);free(idx);
 }else{
  glBindBufferBase(0x90D2,0,buf[0]);
  if(mode==1){
   uint16_t row[2050];for(int i=0;i<1025;i++){row[2*i]=i;row[2*i+1]=i+1025;}
   glBindBuffer(0x8893,buf[1]);glBufferData(0x8893,sizeof row,row,0x88E4);
  }
 }
 glEnable(0x0B71);glViewport(0,0,W,H);CHECK(!glGetError());
}
static void render(int r){
 float cx=.5f+.024f*sinf(.67f*r),cy=.5f+.018f*cosf(.41f*r);
 float lifts[]={.78f,1.22f,1.61f,1.61f,1.22f,.78f};
 glUniform1f(liftID,lifts[(r+6)%6]);glClear(0x4100);glUniform2f(origin,cx,cy);glUniform1f(scale,1.75f);

 if(mode==0)glDrawElements(4,6*N*N,0x1405,NULL);
 if(mode==1)glDrawElementsInstanced(5,2050,0x1403,NULL,1024);
 if(mode==2)glDrawArraysInstanced(5,0,2050,1024);
 glFinish();CHECK(glGetError()==0);
}
#ifdef AUDIT
int main(void){
 setup();
 for(int i=0;i<16;i++){render(i);glReadPixels(0,0,W,H,0x1908,0x1401,pixels[0]);CHECK(!glGetError());CHECK(fwrite(pixels,1,sizeof pixels,stdout)==sizeof pixels);}
 return 0;
}
#else
typedef struct napi_env__ *env_t;
typedef struct napi_value__ *val_t;
typedef struct napi_callback_info__ *info_t;
extern int napi_create_function(env_t,const char *,size_t,val_t(*)(env_t,info_t),void*,val_t*);
extern int napi_create_double(env_t,double,val_t*);
static int pose=-1;
static val_t draw(env_t e, info_t ignored){
 (void)ignored;
 int r=pose++;
 render(r);
 if(r==-1||r==15){
  glReadPixels(0,0,W,H,0x1908,0x1401,pixels[0]);CHECK(glGetError()==0);
  int covered=0;
  for(int q=0;q<W*H;q++)covered+=pixels[0][4*q+3]!=0;
  CHECK(covered>W*H/2);
  fprintf(stderr,"pose=%d size=%dx%d triangles=%d covered=%d\n",r,W,H,2*N*N,covered);
 }
 val_t val;CHECK(!napi_create_double(e,r,&val));return val;
}
val_t napi_register_module_v1(env_t e,val_t exports){
 (void)exports;
 setup();val_t cb;CHECK(!napi_create_function(e,"draw",4,draw,NULL,&cb));return cb;
}

#endif
