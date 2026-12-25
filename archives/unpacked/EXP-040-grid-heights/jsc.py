import engine,json,sys
from pathlib import Path as P
res={}
js=P('bridge.js').read_text()+P('check.js').read_text()
for key in ['edge','grid']:
 b=(P(sys.argv[1])/key).read_bytes()
 chunk=14*65536
 row=dict(n=0,err={},first={})
 for k in range(0,len(b),chunk):
  r=engine.run('(()=>{'+js+'const s="'+b[k:k+chunk].hex()+'";const a=new Uint8Array(s.length/2);for(let i=0;i<a.length;i++)a[i]=parseInt(s.slice(i*2,i*2+2),16);return check(a,'+str(key=='grid').lower()+')})()')
  for m,c in r['err'].items():row['err'][m]=row['err'].get(m,0)+c
  for m,a in r['first'].items():
   a[0]+=row['n'];row['first'].setdefault(m,a)
  row['n']+=r['n']
 res[key]=row
print(json.dumps(dict(jsc=engine.version,rows=res),indent=2))
