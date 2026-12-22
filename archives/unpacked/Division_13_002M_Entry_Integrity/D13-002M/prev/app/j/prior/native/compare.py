from pathlib import Path
import sys,json,hashlib
out=Path(sys.argv[1])
for r in json.loads(Path('raw/a.json').read_bytes())['rows']:
 if r['mode'] not in ('mount','rebind'):continue
 key=str(int(r['mode']=='rebind'))+str(int(r['scenario']=='late'))
 rows=(out/(key+'.txt')).read_bytes().splitlines()
 assert [hashlib.sha256(b).hexdigest() for b in rows]==[e['hash'] for e in r['events']],(key,r['base'])
 trace=(out/(key+'.trace')).read_text().splitlines()
 pkgs=[x.split()[1] for x in trace if x.startswith('init example.org/div13/')]
 assert pkgs==['example.org/div13/'+p for p in ['registry','middle','player','zeta']],pkgs
print('native visit sequences agree, including the leaking control')
