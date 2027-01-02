import csv,json,statistics,math,collections,pathlib
from statistics import median
def check(expr,msg):
 if not expr:raise ValueError(msg)
def read(d,f,p,variants):
 path=pathlib.Path(d)/f'frames-{f}-{p}.csv'
 with open(path) as fp: rows=list(csv.DictReader(fp))
 modes=['original',*variants]
 validate(rows,f,modes)
 return {m:[r for r in rows if r['mode']==m] for m in modes}
def validate(rows,f,modes):
 check(len(rows)==36,'missing rows')
 check({(int(r['sample']),r['mode']) for r in rows}=={(s,m) for s in range(12) for m in modes},'duplicates or missing samples')
 for r in rows:
  check((int(r['width']),int(r['height']))==(960*f,540*f),'resolution mismatch')
  check(math.isfinite(float(r['ms'])) and float(r['ms'])>0,'invalid duration')
  n=960*540*f*f
  check(0<int(r['covered'])<=n and 0<=int(r['coverage_mismatch'])<=int(r['rgba_changed'])<=n,'pixel counts')
  check(0<=int(r['large_error_pixels'])<=int(r['covered']) and 0<=int(r['max_channel_error'])<=255,'color counts')
  check(int(r['triangles'])>0,'triangles')
  if r['mode']=='original':
   check(int(r['triangles'])==2097152 and not any(int(r[k]) for k in ['coverage_mismatch','rgba_changed','max_channel_error','large_error_pixels']),'invalid reference')
 for s in range(12):check(len(set(r['covered'] for r in rows if int(r['sample'])==s))==1,'mismatched references')
def report():
 result=[]
 for d,variants in [('graphics',['coarse','rim']),('fold',['coarse','fold']),('angles',['static','bank']),('holdout',['static','bank'])]:
  for f in (1,4):
   data=[read(d,f,p,variants) for p in (1,2,3)]
   for mode in ['original',*variants]:
    sub=[x[mode] for x in data];rs=sum(sub,[])
    times=lambda l:[float(i['ms']) for i in l]
    med=[median(times(r)) for r in sub]
    msk=sum(int(r['coverage_mismatch'])>0 for r in rs)
    err=max(int(r['large_error_pixels'])/int(r['covered']) for r in rs)
    record={'test':d,'width':960*f,'variant':mode,'triangles':int(rs[0]['triangles']),'samples':len(rs),
      'per_run_median_ms':[round(t,3) for t in med],'pooled_median_ms':round(median(times(rs)),3),
      'below_period':sum(t<=1000/60 for t in times(rs)),'coverage_failures':msk,'peak_mask_error':max(int(r['coverage_mismatch']) for r in rs),
      'worst_rgb_absolute':max(int(r['max_channel_error']) for r in rs),'most_pixels_changed':max(int(r['rgba_changed']) for r in rs),
      'max_large_error_fraction':err,'sampled_quality':msk==0 and err<=.001,'median_20pct_faster_each_run':all(m<=.8*median(times(x['original'])) for m,x in zip(med,data))}
    result.append(record)
 return result
if __name__=='__main__':
 out=report()
 with open('summary.json','w') as fp:json.dump(out,fp,indent=2,allow_nan=False)
 for r in out:
  if r['width']==3840: print(*(r[k] for k in ['test','variant','triangles','pooled_median_ms','coverage_failures','peak_mask_error','worst_rgb_absolute','most_pixels_changed','below_period','median_20pct_faster_each_run']))
