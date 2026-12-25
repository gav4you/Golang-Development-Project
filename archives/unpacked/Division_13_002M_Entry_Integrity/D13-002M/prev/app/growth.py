from export import *
d=P(sys.argv[1]);d.mkdir()
for n in [1,100,10000]:
 root=d/str(n)
 site(root,n,1,1,1797757200)
 lines=[json.loads(x)for x in (root/'downloads.jsonl').read_text().splitlines()]
 assert len(lines)==len(set(x['path'] for x in lines))==4*n+1
 for a in lines:
  b=(root/'public'/a['path']).read_bytes()
  assert sha(b)==a['sha256'] and len(b)==a['bytes']
  if a['path'].startswith('heads/'):
   c=int(a['path'].split('/')[1].split('.')[0])
   page=(root/f'public/course/{c}/index.html').read_bytes()
   assert b==header(c,1,1797757200,page)
 print(n,len(lines),sum(r['bytes'] for r in lines),sha((root/'downloads.jsonl').read_bytes()),flush=True)
 for path in ['heads/1.txt','course/1/index.html']:
  assert (root/'public'/path).read_bytes()==(P('preview/public')/path).read_bytes()
