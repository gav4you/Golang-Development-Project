from pathlib import Path
import numpy as np, subprocess as sp, os, hashlib, json, tempfile
def audit(work):
 exe=work/'audit'
 sp.run(['gcc','-O2','-Wall','-Wextra','-DAUDIT','render.c','-o',str(exe),'-l:libEGL.so.1','-l:libGLESv2.so.2','-lm'],check=True)
 sp.run(['python3',str(Path('fixture.py').resolve())],cwd=work,check=True)
 out={}
 for mode in ('list','row','proc'):
  env=dict(os.environ,LAYOUT=mode,EGL_PLATFORM='surfaceless',LIBGL_ALWAYS_SOFTWARE='1',LP_NUM_THREADS='4')
  with sp.Popen([str(exe)],cwd=work,env=env,stdout=sp.PIPE) as p:
   results=[]
   for i in range(16):
    frame=p.stdout.read(3840*2160*4)
    assert len(frame)==3840*2160*4
    name=work/str(i)
    if mode=='list':name.write_bytes(frame)
    a=np.frombuffer(frame,'u1').reshape(-1,4)
    b=np.fromfile(name,'u1').reshape(-1,4)
    results.append(dict(pose=i,sha256=hashlib.sha256(frame).hexdigest(),changed=int(np.count_nonzero(a.view('<u4')!=b.view('<u4'))),coverageChanges=int(np.count_nonzero(a[:,3]!=b[:,3])),maxDelta=int(np.abs(a.astype('int16')-b).max())))
   assert p.stdout.read()==b'' and p.wait()==0
   out[mode]=results
 print(json.dumps(out,indent=2))
with tempfile.TemporaryDirectory() as tmp:audit(Path(tmp))
