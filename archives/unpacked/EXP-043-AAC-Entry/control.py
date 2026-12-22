# Suppress only the edit box, retaining the same offsets, media bytes and timestamps.
from markers import *
out=P(sys.argv[2]).resolve(); out.mkdir()
source=P(sys.argv[1]).resolve()
before=os.getcwd()
with tempfile.TemporaryDirectory() as temp:
 os.chdir(temp)
 try:
  for name in ['0','60']:
   d=source/name
   init=(d/'init.mp4').read_bytes()
   assert init.count(b'edts')==1
   media=b''.join(x.read_bytes() for x in sorted(d.glob('a*.m4s')))
   info={}
   for tag,b in [('intact',init),('noedit',init.replace(b'edts',b'free'))]:
    ref=decode(b+media,48000)
    info[tag]={k:[start,len(x),detect(start,x)]for k,(start,x)in ref.items()}
   print(name,info)
   (out/(name+'.json')).write_text(json.dumps(info,indent=1)+'\n')
 finally:os.chdir(before)
