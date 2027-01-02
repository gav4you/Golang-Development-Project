"""Build synthetic stack probes. No compiler invocation."""
from pathlib import Path
import json,sys
out=Path(sys.argv[1]); out.mkdir(exist_ok=True)
alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
def vlq(n):
    x=2*abs(n)+(n<0); s=''
    while x>=32:
        s+=alphabet[(x&31)|32];x>>=5
    return s+alphabet[x]
def width(b,mode):
    if mode=='bytes': return len(b)
    text=b.decode('utf8')
    if mode=='runes': return len(text)
    return len(text.encode('utf-16-le'))//2
sources={p.name:p.read_bytes() for p in sorted(Path('inputs').glob('*.go'))}
assert len(sources)==22
for label,value in [('ascii','abc'),('hebrew','שלום'),('combining','e\u0301'),('astral','🚀'),('family','👩‍💻'),('mixed','ש🚀é')]:
    sources['extra-'+label+'.go']=sources['utf8.go'].replace('é雪a'.encode(),value.encode())
for mode in ['bytes','runes','units','guard','precise','bounded']:
    folder=out/mode; folder.mkdir(exist_ok=True)
    lines=['function snap(id,e){console.log(JSON.stringify([id,e.stack.split("\\n")[1]]))}']
    mappings=['']; probes=[]; prev=[0,0,0]
    for i,(file,src) in enumerate(sources.items()):
        (folder/file).write_bytes(src)
        go=src.split(b'\n')
        a=next(j for j,row in enumerate(go) if b'QUAL:' in row)
        for layout in ('inline','newline'):
            lines.append('/*שלום 🚀*/ '); mappings.append(''); last=0
            for role,line in [('prefix',None),('before',a),('helper',None),('after',a+1)]:
                if role=='helper' and layout=='newline':
                    lines.append('');mappings.append('');last=0
                start=lines[-1]
                key=file+'/'+layout+'/'+role
                prefix='snap('+json.dumps(key)+','
                spot=start+prefix
                lines[-1]=spot+'new Error());'
                probes.append(dict(id=key,line=len(lines),file=file,role=role,layout=layout))
                if role=='prefix' and mode!='bounded':continue
                if role=='helper' and mode not in ('guard','precise','bounded'):continue
                col=0 if role=='prefix' else width((spot if mode in ('precise','bounded') and line is not None else start).encode(),'units')
                fields=[col-last];last=col
                if line is not None:
                    byte=go[line].index(b'fmt.Print')
                    original=[i,line,width(go[line][:byte],mode)]
                    fields.extend(v-p for v,p in zip(original,prev));prev=original
                mappings[-1]+=(',' if mappings[-1] else '')+''.join(map(vlq,fields))
    (folder/'bundle.mjs').write_text('\n'.join(lines)+'\n//# sourceMappingURL=bundle.mjs.map\n')
    (folder/'bundle.mjs.map').write_text(json.dumps(dict(version=3,sources=list(sources),names=[],mappings=';'.join(mappings)),separators=(',',':')))
(out/'probes.json').write_text(json.dumps(probes))
