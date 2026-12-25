from playwright.sync_api import sync_playwright
import csv,os,json,sys
from pathlib import Path
rows=list(csv.DictReader(open('vectors.csv')))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROME'],args=['--disable-gpu'])
 page=b.new_page()
 observed=page.evaluate("""xs=>{Object.defineProperty(globalThis,'WebAssembly',{value:undefined});"""+Path('lower.js').read_text()+"""
 const floats=new Float32Array(1), words=new Uint32Array(floats.buffer);
 function bits(x){floats[0]=x;return words[0]}
 return xs.map(v=>{const x=BigInt(v);return [bits(Number(x)),bits(toFloat32(x,x>=0n))]})
 }""",[r['x'] for r in rows])
 b.close()
assert len(rows)==len(observed)==22340
Path(sys.argv[1]).write_text(json.dumps(observed))
for group in sorted(set(r['group'] for r in rows)):
 pairs=[(r,a,b) for r,(a,b) in zip(rows,observed) if r['group']==group]
 assert all(a==int(r['via64']) and b==int(r['direct']) for r,a,b in pairs)
 print(group,len(pairs),sum(a!=b for r,a,b in pairs))
