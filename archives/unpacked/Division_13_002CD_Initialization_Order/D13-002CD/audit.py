import json,sys,hashlib,subprocess,gzip,platform
from pathlib import Path
from graph import schedule
assert __debug__, 'do not use python -O'
root=Path('evidence/build')
def sha(b):return hashlib.sha256(b).hexdigest()
def get(f):return json.loads(f.read_text())
def run(args,src=b''):
    x=subprocess.run(args,input=src,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True,timeout=12)
    if x.stderr:raise ValueError(x.stderr[:280])
    return x.stdout.decode()
def digest(row):return sha(('\n'.join(row)+'\n').encode())
def staged(folder):
    r=get(folder/'report.json')
    for key,a in r['assets'].items():
        data=(folder/key).read_bytes();z=(folder/(key+'.gz')).read_bytes()
        assert sha(data)==a['sha256'] and len(data)==a['decoded'] and len(z)==a['gzip'] and gzip.decompress(z)==data and a['why']
    return r
def graph(path):
    inputs=[json.loads(x) for x in path.read_text().splitlines()]
    return {p['ImportPath']:set(p['Imports']) for p in inputs}
def esm(p):
    return json.loads(run(['node','play.mjs',str(p/'course.js')]))
def compare():
    results=[]
    for case in ('order','override'):
        d=root/case
        native=(d/'native.txt').read_text().splitlines()
        assert schedule(graph(Path('audit')/(case+'.jsonl')))==get(d/'auto/report.json')['order']
        for mode in ('bundle','auto','packages','unsafe','dfs'):
            f=d/mode
            r=staged(f)
            obs=esm(f)
            ok=mode!='dfs' and (case=='order' or mode!='unsafe')
            assert (obs==native)==ok
            for trial in ['traces','replay']:
                for base in ['root','repo']:
                    t=get(Path('evidence')/trial/f'{case}-{mode}-{base}.json')
                    assert t['values']==obs and t['native']==native and t['parity']==ok and not t['errors']
                    assert all(t['checks'].values()) and t['idleSeconds']>=30
                    req=[e for e in t['cdp'] if e['event']=='requestWillBeSent']
                    fin=[e for e in t['cdp'] if e['event']=='loadingFinished']
                    assert len(req)==len(t['network'])==len(fin)
                    assert {e['id'] for e in req}=={e['id'] for e in fin} and not any(e['event']=='loadingFailed' for e in t['cdp'])
                    assert sorted(x['url'].split('/',3)[3] for x in req)==sorted(x['path'][1:] for x in t['network'])
                    assert sorted(x['file'] for x in t['network'])==sorted(r['assets'])
                    for a in t['network']:
                        assert all(a[k]==r['assets'][a['file']][k] for k in ['decoded','gzip','sha256'])
                        assert a['phase']==('tap1' if a['file']=='action.js' else 'open')
                    assert not any(x['phase'] in ['idle','tap2'] for x in req)
                    assert all(t['body'][phase]==sum(x['gzip'] for x in t['network'] if x['phase']==phase) for phase in t['body'])
                    results.append(dict(trial=trial,label=t['label'],match=ok,requests=len(req),body=t['body'],decoded=sum(x['decoded'] for x in t['network']),cdpEncoded=sum(x['encodedDataLength'] for x in fin),minIdle=t['idleSeconds'],clickMs=t['tapMs'],output=digest(obs)))
    return results
def compiler():
    rows=[]
    for case in ('order','override'):
        native=(root/case/'native.txt').read_text().splitlines()
        for variant,log in [('', 'repeat'),('ordered','full'),('effects','effects')]:
            d=root/variant/case
            assert all((d/t).read_text().splitlines()==native for t in ('native.txt','native21.txt','native27.txt'))
            assert esm(d/'auto')==native
            report=staged(d/'auto')
            assert report['split']==(case=='order' and variant!='ordered')
            for compiler,file,kind in [('goesm','esm/div13.js','module'),('gopherjs','gopher.js','commonjs')]:
                raw=(d/file).read_bytes()
                old=get(Path('evidence')/log/(case+'-'+compiler+'.json'))
                assert sha(raw)==old['sha256'] and not old['errors']
                pre=b"Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});\n"
                obs=run(['node','--input-type='+kind],pre+raw).splitlines()
                assert obs==[v.rstrip('\n') for typ,v in old['messages'] if typ=='log']
                assert (obs==native)==bool(variant)
                rows.append(dict(case=case,compiler=compiler,variant=variant or 'unmodified',sha=sha(raw),match=obs==native,output=digest(obs),opening=obs[0],first=obs[1].split(' [')[0],second=obs[2].split(' [')[0]))
    return rows
def barrier():
    d=Path('witness')
    inputs=graph(d/'inputs.jsonl')
    assert inputs.keys()-graph(Path('audit/order.jsonl')).keys()=={'example.org/div13/zz'}
    r=staged(d/'auto')
    assert schedule(inputs)==r['order']
    assert [s.rsplit('/',1)[1] for s in r['effects']]==['registry','zeta','middle']
    orig=root/'order/auto'
    assert (orig/'action.js').read_bytes()==(d/'auto/action.js').read_bytes()
    # Derive strings from the known Go control and the predicted winner of the two installs.
    after=(root/'order/native.txt').read_text().replace('|setM|setZ','|setZ|setM').replace('|play|Z','|play|M')
    assert after==(d/'model.expected').read_text()
    want=after.splitlines()
    short=lambda o:[v.split(' [')[0] for v in o]
    for name in ('auto','packages','bundle','dfs'):
        staged(d/name)
        assert esm(d/name)==want
    pruned=esm(orig)
    assert pruned!=want
    return dict(expectedNotNative=short(want),removedBeforeScheduling=short(pruned),openingGzip=[sum(a['gzip'] for n,a in staged(f)['assets'].items() if n!='action.js') for f in (orig,d/'auto')],sameAction=sha((orig/'action.js').read_bytes()))
print(json.dumps(dict(python=platform.python_version(),node=run(['node','-v']).strip(),runs=compare(),compilers=compiler(),witness=barrier()),indent=2))
