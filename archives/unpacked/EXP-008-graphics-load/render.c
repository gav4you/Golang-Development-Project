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
enum{N=1024,B=64,T=N/B,W=960,H=540,CP=B*B*6};
static float verts[(N+1)*(N+1)][3];
static U idx[N*N*6];
static unsigned char pixels[3][H*W*4];
static int origin,scale;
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
 shader(p,0x8B31,"#version 300 es\nlayout(location=0) in vec3 pos; uniform vec2 center;uniform float zoom;out vec3 color;void main(){gl_Position=vec4((vec2(pos.x,pos.z+pos.y)-center)*zoom, pos.z-0.5,1.0);color=vec3(pos.x,0.5+pos.y*9.0,pos.z);}");
 shader(p,0x8B30,"#version 300 es\nprecision highp float; in vec3 color;out vec4 frag;void main(){frag=vec4(color,1.0);}");
 glLinkProgram(p);int ok=0;glGetProgramiv(p,0x8B82,&ok);CHECK(ok);glUseProgram(p);
 origin=glGetUniformLocation(p,"center");scale=glGetUniformLocation(p,"zoom");
 for(int z=0;z<=N;z++)for(int x=0;x<=N;x++){
 float *v=verts[z*(N+1)+x];v[0]=x/(float)N;v[1]=0.05*sin(x*.04)*cos(z*.04);v[2]=z/(float)N;}
 int k=0;
 for(int j=0;j<T;j++)for(int i=0;i<T;i++)for(int z=j*B;z<(j+1)*B;z++)for(int x=i*B;x<(i+1)*B;x++){
 U a=z*(N+1)+x,b=a+N+1;U f[]={a,b,a+1,a+1,b,b+1};memcpy(&idx[k],f,sizeof(f));k+=6;}
 CHECK(k==N*N*6);
 U buf[2];glGenBuffers(2,buf);glBindBuffer(0x8892,buf[0]);glBufferData(0x8892,sizeof verts,verts,0x88E4);
 glVertexAttribPointer(0,3,0x1406,0,0,NULL);glEnableVertexAttribArray(0);
 glBindBuffer(0x8893,buf[1]);glBufferData(0x8893,sizeof idx,idx,0x88E4);glEnable(0x0B71);glViewport(0,0,W,H);CHECK(!glGetError());
}
int main(int argc,char**argv){
 setup();puts("view,sample,mode,triangles,calls,ms,changed_pixels,covered_pixels");
 float zooms[]={8.f,4.f,1.75f};int reps=argc>1?atoi(argv[1]):10;
 for(int view=0;view<3;view++)for(int r=-1;r<reps;r++){
 float cx=.5f+.024f*sinf(.67f*r),cy=.5f+.018f*cosf(.41f*r),zoom=zooms[view];
 double times[3];int tris[3],calls[3];
 for(int m=0;m<3;m++){
 int mode=(m+r+3)%3;int submitted=0,draws=0;
 double start=now();glClear(0x4100);glUniform2f(origin,cx,cy);glUniform1f(scale,zoom);
 if(mode==0){glDrawElements(4,N*N*6,0x1405,NULL);submitted=N*N*2;draws=1;}
 else{
 // Conservative extents account for terrain displacement. Mode 2 intentionally neglects height.
 float pad=mode==1?.05001f:0.f;
 for(int j=0;j<T;j++){
 if(j/(float)T-pad>cy+1/zoom || (j+1)/(float)T+pad<cy-1/zoom)continue;
 int first=-1,last=-1;
 for(int i=0;i<T;i++){
 if(i/(float)T>cx+1/zoom || (i+1)/(float)T<cx-1/zoom)continue;
 if(first<0)first=i;
 last=i;}
 if(first<0)continue;
 int count=(last-first+1)*CP;
 glDrawElements(4,count,0x1405,(const void*)((uintptr_t)(j*T+first)*CP*sizeof(U)));
 submitted+=count/3;draws++;}}
 glFinish();times[mode]=now()-start;tris[mode]=submitted;calls[mode]=draws;
 glReadPixels(0,0,W,H,0x1908,0x1401,pixels[mode]);CHECK(!glGetError());
 }
 if(r<0)continue;
 int cover=0;for(int q=0;q<W*H;q++)cover+=pixels[0][q*4+3]!=0;CHECK(cover>10000);
 for(int mode=0;mode<3;mode++){
 int diff=0;for(int q=0;q<W*H;q++)diff+=memcmp(pixels[0]+4*q,pixels[mode]+4*q,4)!=0;
 printf("%d,%d,%s,%d,%d,%.4f,%d,%d\n",view,r,mode==0?"full":mode==1?"bounded":"unsafe",tris[mode],calls[mode],times[mode],diff,cover);
 }
 fflush(stdout);
 }
}
