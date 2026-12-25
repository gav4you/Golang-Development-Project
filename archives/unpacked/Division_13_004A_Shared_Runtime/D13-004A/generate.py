from pathlib import Path
import hashlib,json,sys,base64,struct
def digest(b):return hashlib.sha256(b).hexdigest()
def b64(b):return base64.b64encode(hashlib.sha256(b).digest()).decode()
p=Path('sites/packed/public')
template=next(p.glob('course-*js')).read_bytes()
assert digest(template)=='d78f9bfcccda0cae34e28f50f5d453da4ac65db2f0d9abe3d162f9052075bf28'
old=next(p.glob('cues-*bin')).read_bytes()
html=Path('cmd/split/index.html').read_text()
js=template.decode()
prefix,tail=js.split('let cues;\nasync function load(signal)')
ui='const play=document.querySelector'+tail.split('const play=document.querySelector')[1]
prefix=prefix.replace('function Open() {\n  return "Course 1 "', 'function Open(n) {\n  return "Course "+n+" "')
ui=ui.replace('out.textContent=Open();','out.textContent=Open(course);')
loader=Path('cmd/catalog/loader.js').read_text()
def volumes(out):
 out.mkdir()
 allfiles={}
 def keep(body,kind):
  name=kind+'-'+digest(body)+('.js' if kind=='course' else '.bin')
  if name not in allfiles:(out/name).write_bytes(body)
  allfiles[name]=len(body)
  return name
 shared=keep((prefix+loader+ui).encode(),'course')
 # Counterexample. Same integrity check but no comparison to the selected route and revision.
 unbound=keep((prefix+loader.replace('||h.getUint32(0)!==Number(course)||h.getUint32(4)!==Number(revision)','')+ui).encode(),'course')
 rows=[];samples={};summaries=[]
 def layout(n,mode,rev):
  keys={};pages=0
  for i in range(n):
   for v in (1,2):
    x=rows[2*i+v-1][mode]
    for key in ['js','payload']:keys[x[key]]=x[key+'Bytes']
    if rev==v:pages+=x['htmlBytes']
  return dict(total=pages+sum(keys.values()),activeHTML=pages,immutable=len(keys),bytesByExtension={ext:sum(b for k,b in keys.items() if k.endswith(ext)) for ext in ['js','bin']})
 for c in range(1,10001):
  ids=b''.join(hashlib.sha256(str((c-1)*100+i).encode()).digest() for i in range(100))
  if c==1:assert ids==old
  for v in (1,2):
   data=ids if v==1 else hashlib.sha256((str((c-1)*100)+'edit').encode()).digest()+ids[32:]
   label=str(c)+'-'+str(v)
   row={'course':c,'version':v}
   sample=c in (1,2,50,100,5000,10000)
   doc=html.replace('Course 1',f'Course {c}').replace('in course 1<',f'in course {c}<')
   for mode in ('baked','shared'):
    if mode=='baked':
     body=data
     code=js.replace('Course 1 ',f'Course {c} ').replace(digest(old),digest(body)).replace(b64(old),b64(body)).encode()
     page=doc
    else:
     body=struct.pack('>II',c,v)+data
     code=(prefix+loader+ui).encode()
     page=doc.replace('<title>',f'<meta data-course="{c}" data-revision="{v}" data-cues="{digest(body)}"><title>')
    name='course-'+digest(code)+'.js';asset='cues-'+digest(body)+'.bin'
    page=page.replace('@ENTRY@',name).encode()
    if c==1 and v==1 and mode=='baked':
     assert code==template and page==(p/'course/1/index.html').read_bytes()
    x=dict(js=name,payload=asset,htmlBytes=len(page),jsBytes=len(code),payloadBytes=len(body),htmlSHA=digest(page))
    row[mode]=x
    if sample:
     assert keep(body,'cues')==asset and keep(code,'course')==name
     (out/(mode+label+'.html')).write_bytes(page)
     samples[mode+label]=x
   rows.append(row)
  if c in (1,100,10000):
   for mode in ['baked','shared']:
    x=layout(c,mode,1)
    current={k:row[mode][t+'Bytes'] for row in rows[::2] for t in ['js','payload'] for k in [row[mode][t]]}
    x.update(n=c,mode=mode,onlyA=x['activeHTML']+sum(current.values()),currentImmutable=len(current),retainedDelta=x['total']-x['activeHTML']-sum(current.values()))
    assert layout(c,mode,2)['total']==x['total']
    summaries.append(x)
  if c==2:
   # Complete rollback-ready two-course preview.
   for rev in (1,2):
    d=out/f'release{rev}'
    for course in (1,2):
     dest=d/'course'/str(course);dest.mkdir(parents=True)
     (dest/'index.html').write_bytes((out/f'shared{course}-{rev}.html').read_bytes())
     for k in (1,2):
      for field in ('js','payload'):
       f=samples[f'shared{course}-{k}'][field]
       (d/f).write_bytes((out/f).read_bytes())
 (out/'manifest.json').write_text(json.dumps(dict(samples=samples,unbound=unbound,shared=shared),indent=2)+'\n')
 (out/'report.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
 print(json.dumps(dict(sizes=summaries,reportSHA=digest((out/'report.jsonl').read_bytes())),indent=2))
if __name__=='__main__':volumes(Path(sys.argv[1]))
