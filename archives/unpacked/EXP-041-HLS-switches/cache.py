# Local FFprobe HLS demux with controlled URL-keyed cache hits.
from pathlib import Path as P
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from hashlib import sha256
from subprocess import check_output
import json
assert __debug__
sha=lambda b:sha256(b).hexdigest()
log=[]
class Serve(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  path=self.path
  if path not in files:self.send_error(404);return
  hit=path in cache
  b=cache.get(path,files[path])
  if path!='/index.m3u8':cache[path]=b
  trace.append([path,hit,len(b),sha(b)])
  self.send_response(200)
  self.send_header('Content-Length',str(len(b)))
  self.send_header('Content-Type','application/vnd.apple.mpegurl' if path.endswith('m3u8') else 'video/mp4')
  self.end_headers();self.wfile.write(b)
server=ThreadingHTTPServer(('127.0.0.1',0),Serve)
thread=Thread(target=server.serve_forever,daemon=True);thread.start()
def bundle(name,version):
 p=P('streams',name)
 buf=(p/'init.mp4').read_bytes()
 alias='init-'+sha(buf)+'.mp4' if version else 'init.mp4'
 b=(p/'index.m3u8').read_text().replace('init.mp4',alias).encode()
 return {'/index.m3u8':b,'/'+alias:buf,**{'/v%d.m4s'%i:(p/f'v{i}.m4s').read_bytes() for i in range(3)}}
try:
 for old,new in [('low2','avoid'),('high2','fixed8'),('low1','fixed1'),('clock','fixed90')]:
  for version in (False,True):
   cache={}
   for k,name in enumerate([old,new,old]):
    files=bundle(name,version)
    if k:
     for i in range(3):assert files[f'/v{i}.m4s']==cache[f'/v{i}.m4s']
     if not version:assert files['/index.m3u8']==bundle(old,False)['/index.m3u8']
    trace=[]
    r=json.loads(check_output(['ffprobe','-v','error','-protocol_whitelist','http,tcp','-i',f'http://127.0.0.1:{server.server_port}/index.m3u8','-show_entries','packet=pts,dts,duration','-of','json'],timeout=15))
    assert len(trace)==5 and len(r['packets'])==90
    want=name if version or not k else old
    obs=json.loads((P('observations')/(want+'.json')).read_text())
    expected=[p[:3] for x in obs for p in x['packets']]
    actual=[[p[f] for f in ('dts','pts','duration')]for p in r['packets']]
    assert actual==expected
    log.append(dict(pair=[old,new],hashed=version,step=k,name=name,expectedInit=sha(P('streams',name,'init.mp4').read_bytes()),firstTicks=actual[0][1],trace=trace,packetHash=sha(json.dumps(actual).encode())))
finally:
 server.shutdown();server.server_close();thread.join()
print(json.dumps(log,indent=1))
