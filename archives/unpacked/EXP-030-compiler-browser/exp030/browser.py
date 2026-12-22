from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,sys
base=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]);out.mkdir()
sdk=Path(os.environ['GO27'])
def run(b,file):
 r=json.loads(file.read_text());t=r['tool'];name=r['name'];dest=file.parent
 msgs=[];errors=[];urls=[]
 if t=='native':
  c=r['commands'][0];obs=c['out'].rstrip('\r\n');errors=[] if not c['code'] else [c['err']]
 elif 'bytes' not in r:
  r['status']='build failed';return r
 else:
  page=b.new_page()
  page.on('console',lambda m:msgs.append([m.type,m.text]))
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(rt):
   u=rt.request.url;urls.append(u)
   if u=='http://localhost/':rt.fulfill(content_type='text/html',body='<!doctype html><meta charset=utf-8><link rel=icon href=data:,>')
   elif u=='http://localhost/out.js':rt.fulfill(content_type='text/javascript',path=dest/'out.js')
   elif u=='http://localhost/out.wasm':rt.fulfill(content_type='application/wasm',path=dest/'out.wasm')
   elif u=='http://localhost/wasm_exec.js':rt.fulfill(content_type='text/javascript',path=sdk/'lib/wasm/wasm_exec.js')
   else:errors.append('unexpected '+u);rt.abort()
  page.route('**/*',route)
  try:
   page.goto('http://localhost/')
   if t!='wasm':
    assert page.evaluate("()=>{Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});return typeof WebAssembly==='undefined'}")
   if t=='wasm':
    page.add_script_tag(url='/wasm_exec.js')
    page.evaluate("""async()=>{const go=new Go();const mod=await WebAssembly.instantiateStreaming(fetch('/out.wasm'),go.importObject);await go.run(mod.instance)}""")
   elif t=='gopherjs':page.add_script_tag(url='/out.js')
   else:page.evaluate("""async call=>{const m=await import('/out.js');if(call)await m.main()}""",t=='goscript')
   page.wait_for_timeout(250)
  except Exception as e:errors.append(str(e))
  page.close()
  obs=''.join(s for kind,s in msgs if kind=='log').rstrip('\r\n')
  errors.extend(s for kind,s in msgs if kind=='error')
 r.update(observed=obs,messages=msgs,errors=errors,urls=urls,status='error' if errors else 'match' if (obs.replace('\n','') if name=='hold' else obs)==r['want'] else 'different')
 return r
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROME'],args=['--disable-gpu'])
 print(b.version,flush=True)
 for f in sorted(base.glob('*/*/build.json')):
  r=run(b,f)
  print(r['tool'],r['name'],r['status'],r.get('observed','')[:165],str(r.get('errors',[]))[:90],flush=True)
  (out/(r['tool']+'-'+r['name']+'.json')).write_text(json.dumps(r,indent=2))
 b.close()
