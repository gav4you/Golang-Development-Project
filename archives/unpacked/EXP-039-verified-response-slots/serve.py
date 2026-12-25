from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from hashlib import sha256
import re,json,time,gzip
root=Path(__file__).resolve().parent
doc=b'"'+b'x'*(262144-3)+b'"\n'
cue=(root/'cue.bin').read_bytes()
class Handler(BaseHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def do_GET(self):
  p=self.path
  m=re.fullmatch(r'/held/([01])/([01])/[0-3]',p)
  typ='application/json'
  if m:
   b=doc+(b' ' if m[1]=='1' else b'')
   if m[2]=='1':b=gzip.compress(b,mtime=0)
  elif p=='/meta':b=json.dumps(dict(json=sha256(doc).hexdigest(),cue=sha256(cue).hexdigest())).encode()
  elif p=='/cue':b=cue;typ='application/octet-stream'
  elif p=='/':b=(root/'browser.html').read_bytes();typ='text/html; charset=utf-8'
  elif p in ['/browser.mjs','/controls.mjs','/arena.mjs','/verified.mjs','/isolate.mjs']:
   b=(root/p[1:]).read_bytes();typ='text/javascript'
  else:return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type',typ);self.send_header('Cache-Control','no-store')
  if m:
   self.send_header('Transfer-Encoding','chunked')
   if m[2]=='1':self.send_header('Content-Encoding','gzip')
  else:self.send_header('Content-Length',str(len(b)))
  self.end_headers()
  if not m:return self.wfile.write(b)
  try:
   self.wfile.write(('%x\r\n'%len(b)).encode()+b+b'\r\n');self.wfile.flush()
   time.sleep(1);self.wfile.write(b'0\r\n\r\n')
  except (ConnectionResetError,BrokenPipeError):pass
  self.close_connection=True
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',8039),Handler).serve_forever()
