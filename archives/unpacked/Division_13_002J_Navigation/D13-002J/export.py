import json,sys,hashlib,shutil
from pathlib import Path as P
sha=lambda x:hashlib.sha256(x).hexdigest()
d=P(sys.argv[1]);d.mkdir()
pin='fcedcf6e9bc11980a8206e65c1fb54b33796ee90ccff6678eea1cf09a2241303'
old='course-'+pin+'.js'
reports={}
for mode in ['abort','ticket','digest','both']:
 root=P('prior/site/mount')
 code=(root/'preview'/old).read_bytes()
 assert sha(code)==pin and code.count(b'CountPlay();return')==1
 src=code.replace(b'CountPlay();return',b'CountPlay();committedPlays++;return')+P('routes.js').read_bytes()
 if mode in ('abort','digest'):src=src.replace(b"  if(ticket!==latest)return 'obsolete';\n",b'')
 if mode in ('abort','ticket'):src=src.replace(b"  if(sha!==pin)return 'mismatch';\n",b'')
 name='course-'+sha(src)+'.js'
 report={}
 for v,tree in enumerate(['preview','upgrade'],1):
  path=d/mode/tree
  shutil.copytree(root/tree,path)
  assert sha((path/old).read_bytes())==pin
  (path/old).unlink();(path/name).write_bytes(src)
  for c in (1,2):
   p=path/'course'/str(c)/'index.html'
   assert p.read_text().count(old)==1
   p.write_text(p.read_text().replace(old,name))
   report[f'{c}-{v}']=sha(p.read_bytes())
 reports[mode]=report
 print(mode,name,len(src))
(d/'pins.json').write_text(json.dumps(reports,indent=2)+'\n')
