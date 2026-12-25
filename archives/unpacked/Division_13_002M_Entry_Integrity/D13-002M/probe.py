from emit import *
import gzip,time,re
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
def fixtures(mode,base):
 assert base in ('/','/repo/') and mode in ('clean','name','checked','preload','matched','stale')
 pub=P('preview/public')
 js=(pub/script).read_bytes()
 wrong=re.sub(rb'^\$init1([24])\(\);$',lambda m:b'$init1'+str(6-int(m[1])).encode()+b'();',js,flags=re.M)
 assert digest(wrong)==json.loads(P('raw/network.jsonl').read_text().splitlines()[0])['inputs']['order']
 page='course/1/index.html'
 doc=((P('prev/preview/page/public') if mode=='name' else pub)/page).read_text()
 if mode in ('preload','matched'):
  pinattr='' if mode=='preload' else ' integrity="'+doc.split('integrity="')[1].split('"')[0]+'"'
  doc=doc.replace('<title>',f'<link rel=modulepreload href="../../{script}"{pinattr}><title>')
 active=script
 if mode=='stale':
  active='course-'+digest(wrong)+'.js'
  doc=doc.replace(script,active).replace(base64.b64encode(bytes.fromhex(pin)).decode(),base64.b64encode(hashlib.sha256(wrong).digest()).decode())
 h=doc.split('data-cues="')[1][:64]
 cue=f'cues-{h}.bin'
 return {'/lab.html':('text/html',P('lab.html').read_text().replace('BASE',base).replace('MODE',mode).encode()),'/worker.js':('text/javascript',P('worker.js').read_bytes()),'/fixture.js':('text/javascript',js if mode=='clean' else wrong),base+active:('text/javascript',wrong if mode=='stale' else js),base+'course/1/':('text/html',doc.encode()),base+cue:('application/octet-stream',(pub/cue).read_bytes())}
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path not in files:
   self.send_error(404);return
  typ,body=files[self.path];encoded=gzip.compress(body,mtime=0)
  print(time.monotonic(),self.path,len(encoded),digest(body),flush=True)
  self.send_response(200)
  for k,v in [('Content-Type',typ),('Content-Encoding','gzip'),('Content-Length',str(len(encoded))),('Cache-Control','no-store')]:self.send_header(k,v)
  self.end_headers();self.wfile.write(encoded)
if __name__=='__main__':
 files=fixtures(*sys.argv[1:]);server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 print(f'http://127.0.0.1:{server.server_port}/lab.html',flush=True)
 server.serve_forever()
