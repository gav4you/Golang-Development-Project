// Lab only. Compile as a local Node-API module, using the project's GLES setup.
#define FACTOR 4
#define main unused_exp009_main
#include "lod.c"
#undef main
typedef struct napi_env__ *env_t;
typedef struct napi_value__ *val_t;
typedef struct napi_callback_info__ *info_t;
extern int napi_create_function(env_t,const char *,size_t,val_t(*)(env_t,info_t),void*,val_t*);
extern int napi_create_double(env_t,double,val_t*);
static int pose=-1;
static val_t draw(env_t e, info_t ignored){
 (void)ignored;
 int r=pose++;
 float cx=.5f+.024f*sinf(.67f*r),cy=.5f+.018f*cosf(.41f*r);
 float lifts[]={.78f,1.22f,1.61f,1.61f,1.22f,.78f};
 glUniform1f(liftID,lifts[(r+6)%6]);glClear(0x4100);glUniform2f(origin,cx,cy);glUniform1f(scale,1.75f);
 glDrawElements(4,first[1]-first[0],0x1405,NULL);glFinish();CHECK(glGetError()==0);
 if(r==-1||r==15){
  glReadPixels(0,0,W,H,0x1908,0x1401,pixels[0]);CHECK(glGetError()==0);
  int covered=0;
  for(int q=0;q<W*H;q++)covered+=pixels[0][4*q+3]!=0;
  CHECK(covered>W*H/2);
  fprintf(stderr,"pose=%d size=%dx%d triangles=%d covered=%d\n",r,W,H,first[1]/3,covered);
 }
 val_t val;CHECK(!napi_create_double(e,r,&val));return val;
}
val_t napi_register_module_v1(env_t e,val_t exports){
 (void)exports;
 setup();val_t cb;CHECK(!napi_create_function(e,"draw",4,draw,NULL,&cb));return cb;
}
