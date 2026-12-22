from mirror import *
import tempfile
catalog={}
with tempfile.TemporaryDirectory() as tmp:
 for n in [1,100,10000]:
  base=P(tmp)/str(n)
  emit(base,'page',n)
  root=base/'page';public=root/'public'
  rows=[json.loads(s)for s in (root/'downloads.jsonl').read_text().splitlines()]
  assert len(rows)==3*n+1
  lookup={r['path']:r for r in rows}
  assert len(lookup)==len(rows) and not (public/'heads').exists()
  for r in rows:
   b=(public/r['path']).read_bytes()
   assert len(b)==r['bytes'] and sha(b)==r['sha256']
  for c in range(1,n+1):
   h=f'course/{c}/index.html'
   html=(public/h).read_text()
   code=html.split('src="../../')[1].split('"')[0]
   cue='cues-'+html.split('data-cues="')[1][:64]+'.bin'
   assert (public/cue).read_bytes()[:8]==c.to_bytes(4,'big')+bytes([0,0,0,1])
   assert code==rows[0]['path'] and f'Course {c}<' in html
   if c==1:chosen=[lookup[p]for p in [h,code,cue]]
  catalog[n]=dict(files=len(rows),bytes=sum(x['bytes']for x in rows),selected=chosen,report=sha((root/'downloads.jsonl').read_bytes()))
assert catalog[1]['selected']==catalog[100]['selected']==catalog[10000]['selected']
print(json.dumps(catalog,indent=1))
