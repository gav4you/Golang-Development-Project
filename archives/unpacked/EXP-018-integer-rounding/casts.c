#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <inttypes.h>
#include <float.h>
#include <fenv.h>
#include <errno.h>
_Static_assert(FLT_RADIX==2 && FLT_MANT_DIG==24 && DBL_MANT_DIG==53 && sizeof(float)==4,"floating representation");
static uint32_t bits(float a){uint32_t v; memcpy(&v,&a,4); return v;}
int main(void){
 if(fegetround()!=FE_TONEAREST)return 2;
 char line[64], *end;
 while(fgets(line,sizeof line,stdin)){
  volatile double wide;
  volatile float direct,staged;
  errno=0;
  if(line[0]=='-'){
   volatile int64_t v=strtoll(line,&end,10);
   direct=(float)v;wide=(double)v;
  }else{
   volatile uint64_t v=strtoull(line,&end,10);
   direct=(float)v;wide=(double)v;
  }
  if(errno||*end!='\n')return 3;
  staged=(float)wide;
  printf("%" PRIu32 " %" PRIu32 "\n",bits(direct),bits(staged));
 }
 return ferror(stdin)||ferror(stdout);
}
