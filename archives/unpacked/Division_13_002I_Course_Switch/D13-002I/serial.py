"""Change only the scheduler. All idle windows overlap, then one session acts at a time."""
from pathlib import Path
import subprocess,sys
src=Path('trace.mjs').read_text()
assert src.count("runs.push(once(w,'message')")==1
src=src.replace(' const runs=[]',' const runs=[],workers=[],barrier=[]').replace("  runs.push(once(w,'message').then(([row])=>row))","""  workers.push(w)
  barrier.push(once(w,'message'))""").replace(" const rows=await Promise.all(runs)",""" const rows=[]
 await Promise.all(barrier)
 for(const w of workers){
  const reply=once(w,'message')
  w.postMessage('run')
  rows.push((await reply)[0])
 }""").replace('idleMs=performance.now()-start',"""parentPort.postMessage('idle')
   await once(parentPort,'message')
   idleMs=performance.now()-start""")
p=Path('scheduled.mjs')
with p.open('x') as f:f.write(src)
try:subprocess.run(['node',str(p),sys.argv[1]],check=True,timeout=120)
finally:p.unlink()
