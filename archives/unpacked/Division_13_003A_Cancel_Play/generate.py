from pathlib import Path
import hashlib,base64,json,sys,re
def sha(b):return hashlib.sha256(b).hexdigest()
def write(dir,name,b):
 p=dir/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
d=Path('original');out=Path(sys.argv[1]);out.mkdir()
a=next(d.glob('action-*.js'));c=next(d.glob('course-*.js'))
assert sha(a.read_bytes())=='52c3e609210e3f480886dd38e70cef0b97f050df4b0a7e53b6232dc7bf93e2b9'
assert sha(c.read_bytes())=='19af3262cc60779356590b4d7ba878cd904b1155c795c5737d35323afbbe940c'
html=(d/'course/1/index.html').read_text()
cue=re.search(r'"( \[000:.*\])"',a.read_text()).group(1).encode()
assert len(cue)==7100 and cue in Path('src/player/player.go').read_bytes()
for mode in ['old','paint','token','data']:
 folder=out/mode
 core=c.read_text();page=html;body=a.read_bytes();asset=a.name
 if mode!='old':
  page=page.replace('</button>','</button> <button id="cancel" disabled>Cancel</button>')
  core=core.split('const btn=')[0]
  bind=Path('cmd/export/binding.js').read_text()
  load="async function load(){const m=await import('./"+asset+"');return ()=>m.run(g0,g1)}\n"
  if mode=='paint':bind=bind.replace('if(ticket===active)out.textContent=task();','const value=task();if(ticket===active)out.textContent=value;')
  if mode=='data':
   body=cue;asset='cues-'+sha(body)+'.txt'
   load=Path('cmd/export/data.js').read_text().replace('@FILE@',asset).replace('@SRI@','sha256-'+base64.b64encode(hashlib.sha256(body).digest()).decode())
  core+=load+bind
 name='course-'+sha(core.encode())+'.js'
 write(folder,asset,body);write(folder,name,core.encode());write(folder,'course/1/index.html',page.replace(c.name,name).encode())
