// Independent native conversion control on little-endian x86-64. No fast math.
#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <float.h>
_Static_assert(FLT_MANT_DIG==24 && DBL_MANT_DIG==53 && sizeof(float)==4,"binary32 and binary64 needed");
static uint32_t word(float x){uint32_t v;memcpy(&v,&x,4);return v;}
int main(int argc,char**argv){
 if(argc!=2)return 2;
 int neg=!strcmp(argv[1],"signed");
 unsigned char row[16];
 unsigned n=0,d=0,s=0;
 for(;;){
  size_t k=fread(row,1,sizeof row,stdin);
  if(!k)break;
  if(k!=16)return 2;
  uint64_t u;int64_t i;uint32_t a,b;
  memcpy(&u,row,8);memcpy(&i,row,8);memcpy(&a,row+8,4);memcpy(&b,row+12,4);
  volatile double f=neg?(double)i:(double)u;
  d+=word(neg?(float)i:(float)u)!=a;
  s+=word((float)f)!=b;n++;
 }
 printf("%s %u rows direct errors %u staged errors %u\n",argv[1],n,d,s);
 return ferror(stdin)||!n||d||s;
}
