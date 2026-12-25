"""Change only tfdt on fragment 0 of the signed fixture. Hold every coded sample fixed."""
from pathlib import Path as P
import sys,tempfile,subprocess as sp,json,hashlib,os,re
dst=P(sys.argv[1]); dst.mkdir()
script=P('gst.py').resolve()
src=P('seed/signed')
b=(src/'init.mp4').read_bytes()+(src/'v0.m4s').read_bytes()
assert b.count(b'tfdt')==1
i=b.index(b'tfdt')+8
assert b[i-4:i+8]==b'\x01'+bytes(11)
expected=[p[-1] for p in json.load(open('results/signed.json'))['first']['fffile']]
rows=[]
with tempfile.TemporaryDirectory() as temp:
 for base in [0,1,500,1000,1001,1002,1980,2002,30030]:
  data=b[:i]+base.to_bytes(8,'big')+b[i+8:]
  (P(temp)/'fixture.mp4').write_bytes(data)
  for mode in ['file','queue','pipe']:
   r=sp.run([sys.executable,'-B',str(script),mode],cwd=temp,input=data if mode=='pipe' else None,capture_output=True,check=True,timeout=12,env=dict(os.environ,GST_DEBUG_NO_COLOR='1',GST_DEBUG='qtdemux:5'))
   ver,res=json.loads(r.stdout)
   assert [x[-1] for x in res]==expected
   trace=[line.split('qtdemux.c:')[-1] for line in r.stderr.decode().splitlines() if 'Using cslg_shift' in line or 'New segment: time' in line]
   (dst/f'{base}-{mode}.log').write_text('\n'.join(trace)+'\n')
   rows.append([base,mode,res[0][0],res[0][3],round(res[0][3]*30000/1e9)-base-1980,hashlib.sha256(data).hexdigest()])
(dst/'onset.json').write_text(json.dumps(rows,indent=1)+'\n')
for x in rows:print(*x[:5])
