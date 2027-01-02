# Independent mirror of the only recognized full-page grammar.
import base64,hashlib,json,sys
from pathlib import Path as P
if not __debug__:raise RuntimeError('enable checks')
digest=lambda b:hashlib.sha256(b).hexdigest()
pin='3e90d12b2f0348d413cf814e3879e46821b93fcbfeff5bdeb99faa23ecd33852'
script='course-'+pin+'.js'
tag='<script type=module src="../../'+script+'"></script>'
message='Play unavailable. If this persists, reload the page.'
def canonical(i,v,h):
 return (f'<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><meta data-course="{i}" data-revision="{v}" data-cues="{h}"><title>Course {i}</title><h1>Course {i}</h1><ol>'+''.join(f'<li>Lesson {j} in course {i}</li>' for j in range(1,101))+'</ol><output></output> <button disabled>Play</button> <button id="cancel" disabled>Cancel</button>'+tag).encode()
def bind(doc,js,i,v,h):
 if digest(js)!=pin or doc!=canonical(i,v,h):raise ValueError('unreviewed page or module')
 sri=base64.b64encode(bytes.fromhex(pin)).decode()
 return doc.decode().replace('<output>',f'<output>{message}').replace('type=module ',f'type=module integrity="sha256-{sri}" ').encode()
def write(root):
 base=P('prev/preview/page/public')
 js=(base/script).read_bytes()
 root.mkdir()
 with (root/'downloads.jsonl').open('w') as log:
  def put(p,b,why):
   f=root/'public'/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
   print(json.dumps(dict(path=p,sha256=digest(b),bytes=len(b),why=why),separators=(',',':')),file=log)
  put(script,js,'Open verified Go startup, registry and controls')
  for i in [1,2]:
   for v in [1,2]:
    cue=next(b for b in (f.read_bytes() for f in base.glob('*.bin')) if b[:8]==i.to_bytes(4,'big')+v.to_bytes(4,'big'))
    h=digest(cue);put('cues-'+h+'.bin',cue,f'Play course {i} revision {v}')
    if v==1:
     path=f'course/{i}/index.html'
     put(path,bind((base/path).read_bytes(),js,i,v,h),'Open selected titles and entry integrity')
if __name__=='__main__':write(P(sys.argv[1]))
