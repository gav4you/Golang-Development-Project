from pathlib import Path
import json,os,sys,subprocess as sp,concurrent.futures,hashlib,shutil
root=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True)
def fixtures():
 if os.environ.get("HOLD"):
  yield "hold",root/"extra/hold",(root/"hold.txt").read_text()
  return
 if os.environ.get("SWEEP"):
  yield "sweep",root/"extra/sweep","QUAL:sweep:22340,456,0,0,0"
  return
 for dirname in ['qualification','compiler_qualification_v0.1']:
  d=root/dirname
  for r in json.loads((d/'manifest.json').read_text()):
   yield r['id'],d/'fixtures'/r['profile']/r['id'],r['expected']
 yield 'legacy',root/'extra/legacy','QUAL:modern_loop_binding:333'
def run(t):
 tool,(name,d,want)=t
 dest=out/tool/name
 dest.mkdir(parents=True,exist_ok=True)
 env=dict(os.environ,GOTOOLCHAIN='local',GOFLAGS='-buildvcs=false',GOWORK='off',GOPROXY='off',GOENV='off',CGO_ENABLED='0',GOMAXPROCS='2')
 sdk=os.getenv('GO21' if tool=='gopherjs' else 'GO27')
 env.update(GOROOT=sdk,PATH=sdk+'/bin:'+env['PATH'])
 log=dict(tool=tool,name=name,want=want,commands=[])
 def call(*args):
  p=sp.run(args,cwd=d,env=env,timeout=150,text=True,capture_output=True)
  log['commands'].append(dict(args=args,code=p.returncode,out=p.stdout,err=p.stderr))
  return p.returncode==0
 js=dest/'out.js'
 try:
  if tool=='gopherjs':call(tool,'build','-o',str(js),'.')
  if tool=='goesm':
   if call(tool,'build','-o',str(dest/'dist'),'.'):
    f,=(dest/'dist').glob('*.js')
    shutil.copyfile(f,js)
  if tool=='goscript':
   if call(tool,'compile','--package','.','--output',str(dest/'ts')):
    folder=dest/'ts/@goscript/example.com/qualification'/('modern_loop_binding' if name=='legacy' else name)
    f=folder/'main.gs.ts'
    call('esbuild',str(f),'--bundle','--platform=browser','--format=esm','--alias:@goscript='+str(dest/'ts/@goscript'),'--outfile='+str(js))
  if tool=='wasm':
   env.update(GOOS='js',GOARCH='wasm')
   call('go','build','-trimpath','-o',str(dest/'out.wasm'),'.')
  if tool=='native':call('go','run','.')
 except Exception as e:log['error']=repr(e)
 for file in [js,dest/'out.wasm']:
  if file.exists():log.update(bytes=file.stat().st_size,sha256=hashlib.sha256(file.read_bytes()).hexdigest())
 (dest/'build.json').write_text(json.dumps(log,indent=2))
 print(tool,name,log.get('bytes',str(log.get('error','-'))),flush=True)
if __name__=='__main__':
 items=[(tool,f) for f in fixtures() for tool in sys.argv[2:]]
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(run,items))
