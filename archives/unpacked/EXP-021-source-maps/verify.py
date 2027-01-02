"""Verify saved measurements and replay in a clean directory. Optional reader supplied explicitly."""
import json,sys,subprocess,tempfile,hashlib
from pathlib import Path
data=json.loads(Path('results.json').read_bytes())
assert data['mozilla']=='0.5.7'
rows=data['observations']
assert len(rows)==1344
for mode,summary in data['summary'].items():
    arm=[r for r in rows if r['mode']==mode]
    assert len(arm)==len({r['id'] for r in arm})==224
    assert sum(r['expected'] is None for r in arm)==112
    for reader,tallies in summary.items():
        invalid=[r for r in arm if r['got'][reader]!=r['expected']]
        assert sum(tallies.values())==len(invalid)
        assert tallies['wrongTarget']==sum(r['expected'] is not None for r in invalid)
        assert tallies['prefix']==sum(r['id'].endswith('/prefix') for r in invalid)
        for kind in ['inline','newline']:
            assert tallies[kind]==sum(r['id'].endswith('/'+kind+'/helper') for r in invalid)
        if mode=='bounded': assert not invalid
    helpers=[r for r in arm if r['expected'] is None and r['got']['stack']]
    print(mode,'incorrect Go frames',len(helpers),'from another file',sum(r['got']['stack'][0]!=r['id'].split('/')[0] for r in helpers))
optional=sys.argv[1:]
if not optional:
    for arm in data['summary'].values(): del arm['mozilla']
    for r in rows: del r['got']['mozilla']
    data['mozilla']=None
for i in range(3):
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([sys.executable,'generate.py',tmp],check=True)
        for path in Path('maps').glob('*.map'):
            assert path.read_bytes()==(Path(tmp)/path.stem/'bundle.mjs.map').read_bytes()
            assert Path('example/bundle.mjs').read_bytes()==(Path(tmp)/path.stem/'bundle.mjs').read_bytes()
        out=Path(tmp)/'raw.json'
        subprocess.run(['node','measure.mjs',tmp,out,*optional],stdout=subprocess.DEVNULL,check=True)
        replay=json.loads(out.read_bytes())
        print(i+1,replay['node'],replay['v8'],replay['mozilla'],hashlib.sha256(out.read_bytes()).hexdigest())
        for key in ['node','v8']: replay[key]=data[key]
        assert replay==data
print('All three replays matched. Optional Mozilla comparison included:',bool(optional))
