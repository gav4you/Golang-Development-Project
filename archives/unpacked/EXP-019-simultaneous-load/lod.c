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
static U idx[N*N*14];
static int first[4];
static unsigned char pixels[3][H*W*4];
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
 shader(p,0x8B31,"#version 300 es\nlayout(location=0) in vec3 pos; uniform vec2 center;uniform float zoom;uniform float lift;out vec3 color;void main(){gl_Position=vec4((vec2(pos.x,pos.z+pos.y*lift)-center)*zoom, pos.z-0.5,1.0);color=vec3(pos.x,0.5+pos.y*9.0,pos.z);}");
 shader(p,0x8B30,"#version 300 es\nprecision highp float; in vec3 color;out vec4 frag;void main(){frag=vec4(color,1.0);}");
 glLinkProgram(p);int ok=0;glGetProgramiv(p,0x8B82,&ok);CHECK(ok);glUseProgram(p);
 liftID=glGetUniformLocation(p,"lift");CHECK(liftID>=0);origin=glGetUniformLocation(p,"center");scale=glGetUniformLocation(p,"zoom");
 for(int z=0;z<=N;z++)for(int x=0;x<=N;x++){
 float *v=verts[z*(N+1)+x];v[0]=x/(float)N;v[1]=0.05*sin(x*.04)*cos(z*.04);v[2]=z/(float)N;}
 // Preserve projected turning points of this static height field.
 enum{Q=N/4}; static int masks[2][Q][Q];
 for(int group=0;group<2;group++){int (*fine)[Q]=masks[group];
 for(int j=0;j<Q;j++)for(int i=0;i<Q;i++){
  fine[j][i]=(i==0 || i==Q-1 || j==0 || j==Q-1);
  for(int x=i*4;x<=i*4+4;x++)for(int z=j*4;z<j*4+4;z++){
   int v=z*(N+1)+x;
   float slope=1+N*(verts[v+N+1][1]-verts[v][1]);
   float dz=slope-1;
   if(fabsf(slope)<.20f || (group && (fabsf(1+.60f*dz)<.20f || fabsf(1+1.4f*dz)<.20f || fabsf(1+1.8f*dz)<.20f)))fine[j][i]=1;
  }
 }
 }
 int k=0;
 for(int mode=0;mode<3;mode++){
  first[mode]=k;int (*fine)[Q]=masks[mode==2];
  int s=mode?4:1;
  for(int z=0;z<N;z+=s)for(int x=0;x<N;x+=s){
   U a=z*(N+1)+x,b=a+s*(N+1);
   int j=z/s,i=x/s;
   if(mode && fine[j][i]){
    for(int dz=0;dz<s;dz++)for(int dx=0;dx<s;dx++){
     U q=a+dz*(N+1)+dx,w=q+N+1;
     U f[]={q,w,q+1,q+1,w,w+1};memcpy(&idx[k],f,sizeof f);k+=6;
    }
   }else if(mode && (fine[j][i-1] || fine[j+1][i] || fine[j][i+1] || fine[j-1][i])){
    // Fan from real centre, all outer edge samples, coarse inner edges.
    U corner[]={a,b,b+s,a+s,a};
    int split[]={fine[j][i-1],fine[j+1][i],fine[j][i+1],fine[j-1][i]};
    for(int e=0;e<4;e++){
     int parts=split[e]?s:1, delta=((int)corner[e+1]-(int)corner[e])/parts;
     for(int t=0;t<parts;t++){
      idx[k++]=a+s/2*(N+2);idx[k++]=corner[e]+delta*t;idx[k++]=corner[e]+delta*(t+1);
     }
    }
   }else{
    U f[]={a,b,a+s,a+s,b,b+s};memcpy(&idx[k],f,sizeof(f));k+=6;
   }
  }
 }
 first[3]=k;CHECK(first[1]==6*N*N && k<N*N*14);
 U buf[2];glGenBuffers(2,buf);glBindBuffer(0x8892,buf[0]);glBufferData(0x8892,sizeof verts,verts,0x88E4);
 glVertexAttribPointer(0,3,0x1406,0,0,NULL);glEnableVertexAttribArray(0);
 glBindBuffer(0x8893,buf[1]);glBufferData(0x8893,sizeof idx,idx,0x88E4);glEnable(0x0B71);glViewport(0,0,W,H);CHECK(!glGetError());
}
int main(void){
 setup();
 puts("width,height,sample,mode,triangles,ms,coverage_mismatch,rgba_changed,covered,max_channel_error,large_error_pixels");
 for(int r=-1;r<12;r++){
  float cx=.5f+.024f*sinf(.67f*r),cy=.5f+.018f*cosf(.41f*r);
  float lifts[]={.78f,1.22f,1.61f,1.61f,1.22f,.78f};glUniform1f(liftID,lifts[(r+6)%6]);double times[3];
  for(int m=0;m<3;m++){
   int mode=(m+r+3)%3;
   double start=now();glClear(0x4100);glUniform2f(origin,cx,cy);glUniform1f(scale,1.75f);
   glDrawElements(4,first[mode+1]-first[mode],0x1405,(const void*)((uintptr_t)first[mode]*sizeof(U)));
   glFinish();times[mode]=now()-start;
   glReadPixels(0,0,W,H,0x1908,0x1401,pixels[mode]);CHECK(!glGetError());
  }
  if(r<0)continue;
  for(int mode=0;mode<3;mode++){
   int covered=0,diff=0,edge=0,worst=0,large=0;
   for(int q=0;q<W*H;q++){
    unsigned char *a=&pixels[0][q*4],*b=&pixels[mode][q*4];
    covered+=a[3]!=0;edge+=a[3]!=b[3];diff+=memcmp(a,b,4)!=0;
    if(a[3] && b[3]){
     int err=0;for(int i=0;i<3;i++){int v=abs(a[i]-b[i]); if(v>err)err=v;}
     if(err>worst)worst=err;
     large+=err>8;
    }
   }
   CHECK(covered>W*H/2);
   printf("%d,%d,%d,%s,%d,%.4f,%d,%d,%d,%d,%d\n",W,H,r,mode==0?"original":mode==1?"static":"bank",(first[mode+1]-first[mode])/3,times[mode],edge,diff,covered,worst,large);
  }
  fflush(stdout);
 }
 return 0;
}
