"""Local reference only. Check the reviewed fixture BEFORE copying the browser files."""
import hashlib,json,gzip,tempfile,shutil,sys,urllib.request,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from graph import schedule
def need(ok,s):
    if not ok:raise ValueError(s)
def read(p):return json.loads(p.read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def source(p):return {str(f.relative_to(p)):sha(f.read_bytes()) for f in p.rglob('*') if f.is_file()}
def stage(case,build,out):
    need(case in ('order','override'),'unverified case')
    baseline=Path('evidence/build')/case
    need(source(build/'src')==source(baseline/'src'),'unreviewed input graph')
    need((build/'native.txt').read_bytes()==(baseline/'native.txt').read_bytes(),'native oracle mismatch')
    inputs=[json.loads(line) for line in Path('audit',case+'.jsonl').read_text().splitlines()]
    graph={f['ImportPath']:set(f['Imports']) for f in inputs}
    report=read(build/'auto/report.json')
    need(schedule(graph)==report['order'],'schedule mismatch')
    need(report==read(baseline/'auto/report.json'),'unreviewed report')
    need(report['split']==(case=='order'),'unsafe partition')
    need(not out.exists(),'destination exists')
    totals={'opening':0,'play':0}
    files={}
    for name,asset in report['assets'].items():
        b=(build/'auto'/name).read_bytes()
        z=(build/'auto'/(name+'.gz')).read_bytes()
        need(sha(b)==asset['sha256'] and asset['decoded']==len(b) and asset['gzip']==len(z) and gzip.decompress(z)==b,'asset mismatch')
        totals['play' if name=='action.js' else 'opening']+=len(z)
        files[name]=b
    need(totals['opening']<=50000,'opening limit')
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        d=Path(temp)/'stage'
        for name,b in files.items():
            p=d/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
        d.rename(out)
    return totals
def test():
    from functools import partial
    class Local(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    with tempfile.TemporaryDirectory() as tmp:
        d=Path(tmp);base=Path('evidence/build')
        for case in ('order','override'):
            web=d/case
            print(case,stage(case,base/case,web))
            stage(case,base/case,web/'repo')
            with ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(web))) as server:
                th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
                try:
                    for prefix in ('/','/repo/'):
                        for name,a in read(base/case/'auto/report.json')['assets'].items():
                            url='http://127.0.0.1:'+str(server.server_port)+prefix+name.removesuffix('index.html')
                            with urllib.request.urlopen(url,timeout=4) as f:
                                need(f.status==200 and sha(f.read())==a['sha256'],'bad static response')
                            print(case,prefix+name.removesuffix('index.html'),a['why'])
                finally:server.shutdown();th.join()
        copied=d/'copied'
        shutil.copytree(base/'order',copied)
        def negative(path,bad,why):
            original=path.read_bytes();path.write_bytes(bad)
            try:stage('order',copied,d/'reject')
            except ValueError as e:
                need(str(e)==why and not (d/'reject').exists(),'wrong failure')
                print('rejected',why)
            else:raise AssertionError(why)
            finally:path.write_bytes(original)
        negative(copied/'src/middle/a.go',b'package middle\n','unreviewed input graph')
        negative(copied/'native.txt',b'bad','native oracle mismatch')
        report=read(copied/'auto/report.json')
        report['order'].reverse()
        negative(copied/'auto/report.json',json.dumps(report).encode(),'schedule mismatch')
        negative(copied/'auto/action.js',b'bad','asset mismatch')
        negative(copied/'auto/course.js.gz',b'bad','asset mismatch')
if __name__=='__main__':
    if len(sys.argv)==1:test()
    else:print(stage(sys.argv[1],Path(sys.argv[2]),Path(sys.argv[3])))
