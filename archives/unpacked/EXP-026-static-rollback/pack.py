"""Fixture-specific exporter. See README for grammar limits."""
from pathlib import Path
import hashlib, re, sys
def pack(root,mode,support,dest):
    assert mode in ['pool','copies'] and 'B' in support and set(support)<=set('ABC')
    files={}
    for rev in support:
        pages=root/('pages-'+mode)/rev
        if rev=='B':
            for html in pages.rglob('index.html'):files[html.relative_to(pages)]=html
        entry=re.search('src="\\./([^"]+)"',(pages/'index.html').read_text())[1]
        path=Path(entry)
        assert not path.is_absolute() and '..' not in path.parts
        src=root/mode/path
        text=src.read_text()
        leaves=re.findall(r"(?:import\(|new URL\()'\./([a-f0-9]{64}\.(?:mjs|mp4))'",text)
        if len(leaves)!=2:raise ValueError('fixture edges')
        for item in [path]+[path.parent/name for name in leaves]:
            obj=root/mode/item
            if hashlib.sha256(obj.read_bytes()).hexdigest()!=item.stem:raise ValueError('digest mismatch')
            files[item]=obj
    dest.mkdir()
    for item,src in files.items():
        target=dest/item
        target.parent.mkdir(exist_ok=True,parents=True)
        target.write_bytes(src.read_bytes())
    return sum((dest/p).stat().st_size for p in files)
if __name__=='__main__':
    root=Path(sys.argv[1])
    for mode in ['copies','pool']:
        for policy,revs in [('current','B'),('pair','BC'),('retained','ABC')]:
            print(mode,policy,pack(root,mode,revs,root/(mode+'-'+policy)))
    # Corrupt only a temporary fixture copy, then restore it.
    m=next((root/'pool').rglob('*.mjs'))
    old=m.read_bytes()
    try:
        m.write_bytes(old+b' ')
        try:pack(root,'pool','ABC',root/'corrupt')
        except ValueError as e:assert str(e)=='digest mismatch'
        else:raise AssertionError('bad module accepted')
        assert not (root/'corrupt').exists()
        print('altered module refused before export')
    finally:m.write_bytes(old)
