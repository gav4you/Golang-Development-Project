#include <stdint.h>
#include <stdio.h>
#include <inttypes.h>
#include <fenv.h>
#include <float.h>
_Static_assert(FLT_RADIX==2 && FLT_MANT_DIG==24 && DBL_MANT_DIG==53,"precision");
int main(void){
 if(fegetround()!=FE_TONEAREST)return 2;
 puts("exponent,probes,wideDifferences,directErrors,stickyErrors");
 for(unsigned e=53;e<=63;e++){
  uint64_t u=UINT64_C(1)<<(e-23),base=UINT64_C(1)<<e;
  unsigned bad=0,diff=0,jam=0;
  for(unsigned i=0;i<(1u<<23);i++){
   uint64_t lo=base+i*u;
   // Select the neighbor for which binary64 ties to the wrong binary32 endpoint.
   uint64_t x=lo+u/2+1-2*(i&1);
   volatile double mid=(double)x;
   float direct=(float)x,stage=(float)mid;
   double correct=(double)(lo+(1-(i&1))*u);
   uint64_t top=(x>>11)|((x&2047)!=0);
   float reduced=(float)((double)top*2048.0);
   bad+=(double)direct!=correct;
   diff+=direct!=stage;
   jam+=(double)reduced!=correct;
  }
  printf("%u,%u,%u,%u,%u\n",e,1u<<23,diff,bad,jam);
  if(bad||jam||diff!=(1u<<23))return 1;
 }
}
