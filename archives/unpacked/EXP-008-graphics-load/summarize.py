from statistics import median
import json,csv
rows=list(csv.DictReader(open('frames.csv')))
assert len(rows)==108
result={}
for v in '012':
 view={}
 for mode in ['full','bounded','unsafe']:
  r=[i for i in rows if i['view']==v and i['mode']==mode]
  assert len(r)==12
  dt=[float(i['ms']) for i in r]
  changed=[int(i['changed_pixels']) for i in r]
  view[mode]={'median_ms':round(median(dt),2),'median_triangles':median(int(i['triangles']) for i in r),'max_pixels_changed':max(changed),'views_changed':sum(bool(c) for c in changed),'over_60hz_budget':sum(x>1000/60 for x in dt)}
 assert view['bounded']['max_pixels_changed']==0
 result[['close','medium','wide'][int(v)]]=view
assert result['close']['unsafe']['views_changed']>0
# Offline discrete event replay. A single serial renderer and idealized 60 Hz camera.
# At each completion, accept the newest arrived state (mailbox) or next request (FIFO).
costs=[float(i['ms']) for i in rows if i['mode']=='bounded']
costs=costs+costs[:12]
period=1000/60
def replay(latest):
 t=0; idx=0; done=[]; age=[]; skipped=0
 while idx<len(costs):
  t=max(t,idx*period)
  if latest:
   newest=min(int((t+1e-8)/period),len(costs)-1)
   skipped+=newest-idx
   idx=newest
  t+=costs[idx]
  done.append(idx)
  age.append(t-idx*period)
  idx+=1
 assert len(done)+skipped==len(costs) and done[-1]==len(costs)-1
 return dict(requested=len(costs),rendered=len(done),superseded=skipped,final_state_delay_ms=round(age[-1],2),max_age_ms=round(max(age),2),finished_within_one_period=sum(a<=period for a in age),rendered_indices=done)
result['simulated_replay']={'fifo':replay(False),'latest':replay(True)}
with open('results.json','w') as out:json.dump(result,out,indent=2)
print(json.dumps(result,indent=1))
