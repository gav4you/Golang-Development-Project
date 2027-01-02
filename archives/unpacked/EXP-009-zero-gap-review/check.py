from summarize import *
from copy import deepcopy
modes=['original','static','bank']
with open('angles/frames-4-1.csv') as f:base=list(csv.DictReader(f))
validate(base,4,modes)
def reject(r):
 try: validate(r,4,modes)
 except ValueError: return
 raise AssertionError("bad evidence accepted")
reject(base[:-1])
reject([base[1]]+base[1:])
for key,val in [('ms','nan'),('ms','-5'),('width','1920'),('coverage_mismatch','-1'),('triangles','0'),('max_channel_error','999'),('mode','UNKNOWN'),('rgba_changed','1')]:
 rows=deepcopy(base);rows[0][key]=val;reject(rows)
print('10 invalid evidence sets rejected')
raw=report()
assert len(raw)==24
assert raw==json.load(open('summary.json'))
assert sum(r['samples'] for r in raw)==864
for n in ['original','new']:
 assert json.load(open('api/'+n+'-tests.json'))['passed']==12
print('Graphics summary reproduced from 864 draws. Two API test reports recorded.')
