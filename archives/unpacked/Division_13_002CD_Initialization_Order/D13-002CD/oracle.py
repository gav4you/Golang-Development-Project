from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,sys,hashlib,gzip
base=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]);out.mkdir()
def run(b,c,tool):
 d=base/c
 f=d/('esm/div13.js' if tool=='goesm' else 'gopher.js')
 raw=f.read_bytes()
 msgs=[];errors=[];urls=[]
 page=b.new_page()
 page.on('console',lambda m:msgs.append([m.type,m.text]))
 page.on('pageerror',lambda e:errors.append(str(e)))
 def route(rt):
  u=rt.request.url;urls.append(u)
  if u=='http://localhost/':rt.fulfill(content_type='text/html',body='<!doctype html><meta charset=utf-8><link rel=icon href=data:,>')
  elif u=='http://localhost/out.js':rt.fulfill(content_type='text/javascript',path=f)
  else:errors.append('unexpected '+u);rt.abort()
 page.route('**/*',route)
 try:
  page.goto('http://localhost/')
  assert page.evaluate("()=>{Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});return typeof WebAssembly==='undefined'}")
  if tool=='gopherjs':page.add_script_tag(url='/out.js')
  else:page.evaluate("async()=>{await import('/out.js')}")
  page.wait_for_timeout(500)
 except Exception as e:errors.append(str(e))
 page.close()
 obs=[t.rstrip('\n') for k,t in msgs if k=='log']
 errors.extend(t for k,t in msgs if k=='error')
 want=(d/'native.txt').read_text().splitlines()
 ok=obs==want and not errors and urls==['http://localhost/','http://localhost/out.js']
 r=dict(case=c,tool=tool,browser=b.version,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),gzip9=len(gzip.compress(raw,mtime=0)),messages=msgs,errors=errors,urls=urls,match=ok)
 print(c,tool,ok,[s[:70] for s in obs][:4],str(errors)[:180],flush=True)
 (out/(c+'-'+tool+'.json')).write_text(json.dumps(r,indent=2))
 return ok
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROME'],args=['--disable-gpu'])
 results=[run(b,c,t) for c in ['order','override'] for t in ['goesm','gopherjs']]
 b.close()
 if not all(results):sys.exit(1)
