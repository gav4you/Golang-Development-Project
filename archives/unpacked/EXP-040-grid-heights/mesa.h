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
