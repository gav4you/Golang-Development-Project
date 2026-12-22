"""Static fixtures. Run from this directory with a fresh output directory."""
import sys, hashlib, json, zipfile
from pathlib import Path
def sha(b): return hashlib.sha256(b).hexdigest()
def build(out,kit):
    out.mkdir()
    assert sha(kit.read_bytes())=='a95c033a919522d537aaa616bc3bd47c752c07342d3b4b2b4028f4e1fb3dc76d'
    clip=zipfile.ZipFile(kit).read('synthetic-8k30.mp4')
    bounded=Path('bounded.mjs').read_bytes()
    legacy=Path('legacy.mjs').read_bytes()
    assert sha(bounded)=='2756ecb61698acf98f94e5570ba2d9b2738da4c3d327f03f8b45b109dbcd05b2'
    assert sha(legacy)=='15f5fa96bb0117a3270323d84d2267d8c9e9f77058c5f3a03be538e824b9ada4'
    routes=['','watch/','he/watch/']
    def put(p,b):
        p.parent.mkdir(parents=True,exist_ok=True)
        if p.exists() and p.read_bytes()!=b: raise ValueError('conflicting path')
        p.write_bytes(b)
    def pages(folder,entry,base):
        for route in routes:
            src={'root':'/','doc':'./','depth':'../'*route.count('/')+'./'}[base]+entry
            put(folder/route/'index.html',f'<!doctype html><meta charset=utf-8><title>ForX</title><output>Loading</output><script type="module" src="{src}"></script>'.encode())
    def module(rev,api,video):
        return f"""export const revision='{rev}';
export const lazy=()=>import('./{api}');
export const clip=new URL('./{video}',import.meta.url);
if(typeof document!=='undefined'){{
 const out=document.querySelector('output');
 out.textContent=revision;
 const b=document.createElement('button');
 b.textContent='Load client';
 b.onclick=async()=>{{try{{await lazy();out.textContent=revision+' ready'}}catch{{out.textContent='Keep edits and reload'}}}};
 out.after(b);
}}
""".encode()
    # A separate, older owner site shares the origin in the routing control.
    for mode in ['root','doc','depth']:
        for mount,rev,body in [('', 'owner',legacy),('forx','project',bounded)]:
            p=out/mode/mount
            put(p/'assets/main.mjs',module(rev,'api.mjs','sample.mp4'))
            put(p/'assets/api.mjs',body)
            pages(p,'assets/main.mjs',mode)
    sizes={}
    for mode in ['copies','pool']:
        p=out/mode
        for rev in 'ABC':
            api=bounded+b"\nexport const tag='"+rev.encode()+b"';\n"
            media=sha(clip)+'.mp4'
            name=sha(api)+'.mjs'
            entry=module(rev,name,media)
            folder='objects/' if mode=='pool' else 'releases/'+sha(entry)+'/'
            for path,b in [(media,clip),(name,api),(sha(entry)+'.mjs',entry)]:
                put(p/folder/path,b)
            pages(out/('pages-'+mode)/rev,folder+sha(entry)+'.mjs','depth')
        files=[f for f in p.rglob('*') if f.is_file()]+list((out/('pages-'+mode)/'B').rglob('*.html'))
        sizes[mode]=dict(files=len(files),bytes=sum(f.stat().st_size for f in files))
    print(json.dumps(sizes,sort_keys=True))
if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]))
