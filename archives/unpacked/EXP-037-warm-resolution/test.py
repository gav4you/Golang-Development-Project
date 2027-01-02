from pathlib import Path
from tempfile import TemporaryDirectory
import json,os,sys,subprocess as sp,hashlib,shutil,itertools
from engine import run,version
if not __debug__:raise RuntimeError('do not disable assertions')
dest=Path(sys.argv[1]);dest.mkdir()
def sha(b):return hashlib.sha256(b).hexdigest()
def emit(p,obj):p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
source="module.exports = {ms: require('ms')};\n"
allow={sha(source.encode())}|{sha(Path('vendor',n,'index.js').read_bytes()) for n in ['new','old']}
def fixture(r,layout):
 def put(p,s):
  t=r/p;t.parent.mkdir(parents=True,exist_ok=True);t.write_text(s)
 def pkg(parent,rev):shutil.copytree('vendor/'+rev,r/parent/'node_modules/ms')
 def file(parent,rev,suffix='.js'):put(parent+'/node_modules/ms'+suffix,Path('vendor',rev,'index.js').read_text())
 for p in ['store/shared','store/twin','C']:put(p+'/plugin.cjs',source)
 for host in 'AB':
  (r/host).mkdir()
  target='twin' if host=='B' and layout=='retarget' else 'shared'
  (r/host/'plugin.cjs').symlink_to('../store/'+target+'/plugin.cjs')
 pkg('','new');pkg('C','old');pkg('store/twin','old')
 if layout=='noise':
  for i in range(100):put('B/node_modules/course'+str(i)+'/index.js','// unrelated\n')
 if layout=='empty-dir':(r/'B/node_modules/ms').mkdir(parents=True)
 if layout=='same-B':pkg('B','new')
 if layout=='older-B':pkg('B','old')
 if layout=='older-shared':pkg('store/shared','old')
 if layout=='near-file':file('B','old')
 if layout=='file-before-dir':file('.','old')
 if layout=='extensionless':file('store/shared','old','')
 if layout=='fallback':pkg('store','old')
 if layout=='same-link':
  (r/'B/node_modules').mkdir()
  (r/'B/node_modules/ms').symlink_to('../../node_modules/ms',target_is_directory=True)
 if layout=='main':
  m=r/'node_modules/ms/package.json'
  data=json.loads(m.read_text());data['main']='./alternate.js';emit(m,data)
  put('node_modules/ms/alternate.js',Path('vendor/old/index.js').read_text())
 if layout=='byte-change':put('node_modules/ms/index.js',Path('vendor/old/index.js').read_text())
 if layout=='shadow-index':put('node_modules/ms/index',Path('vendor/old/index.js').read_text())
 if layout=='manifest-noise':
  m=r/'node_modules/ms/package.json';m.write_text(m.read_text()+'\n')
def inspect(r,rel):
 p=r/rel
 if not p.exists():return ['absent']
 if p.is_dir():return ['dir']
 assert p.is_file()
 return ['file',sha(p.read_bytes()),str(p.resolve().relative_to(r))]
def semantic(r,rel,value,preserve):
 # Contract for this fixture only. A directory and a missing file both fail
 # this resolver's file predicate. Child candidates are probed separately.
 if value[0]!='file':return ['not-file']
 if Path(rel).name=='package.json':
  # Preserve order and every field. Only normalize JSON whitespace/escaping.
  return ['json',sha(json.dumps(json.loads((r/rel).read_text()),separators=(',',':')).encode())]
 return value[:2] if preserve else value
class Unsupported(Exception):pass
def build(r,preserve,legacy=False):
 watches={};paths=[];factories={};deps={}
 def probe(rel):
  rel=str(rel);value=inspect(r,rel);watches[rel]=value
  if value[0]=='file':return rel if preserve else value[2]
 def child(parent):
  # Only the two pinned ms packages, their synthetic variants and JS file shadows.
  for base in [parent,*parent.parents]:
   opt=base/'node_modules/ms'
   for ext in ('','.js','.json','.node'):
    found=probe(str(opt)+ext)
    if found:
     if ext not in ('','.js'):raise Unsupported(found)
     return found
   meta=probe(opt/'package.json')
   if meta:
    j=json.loads((r/meta).read_text());assert j.get('main','index') in ['index','./index','./alternate.js','index.js'] and 'exports' not in j
    target=opt/j.get('main','index')
    for ext in ('','.js','.json','.node'):
     found=probe(str(target)+ext)
     if found:
      if ext in ('.json','.node'):raise Unsupported(found)
      return found
    raise Unsupported('unresolved main')
   for ext in (['.js'] if legacy else ['.js','.json','.node']):
    hit=probe(opt/('index'+ext))
    if hit:
     if ext!='.js':raise Unsupported(hit)
     return hit
  raise RuntimeError('unresolved')
 for host in 'ABC':
  entry=probe(host+'/plugin.cjs')
  dep=child(Path(entry).parent)
  paths.append([entry,dep])
  for name in (entry,dep):
   b=(r/name).read_bytes();digest=sha(b);assert digest in allow
   factories[name]=(digest,b.decode())
  deps[entry]=dep
 keys=sorted(factories)
 lock={'preserve':preserve,'paths':paths,'files':{k:factories[k][0] for k in keys}}
 # One separate factory for each resolved file. No merging by digest.
 fs=','.join('function(module,require){\n'+factories[k][1]+'\n}' for k in keys)
 edges=[keys.index(deps[k]) if k in deps else -1 for k in keys]
 roots=[keys.index(p[0]) for p in paths]
 code='(function(){const f=['+fs+'],d='+json.dumps(edges)+',cache=[];function get(i){if(cache[i])return cache[i].exports;const m=cache[i]={exports:{}};f[i](m,k=>{if(k!=="ms"||d[i]<0)throw Error("edge");return get(d[i])});return m.exports}return '+Path('probe.js').read_text().strip()+'(...'+json.dumps(roots)+'.map(get))})()'
 observed=run(code)
 return dict(schema=1 if legacy else 2,lock=lock,watched=watches,inputs={k:semantic(r,k,v,preserve) for k,v in watches.items()},js=sha(code.encode()),observed=observed),code
def check(r,old,policy,mode):
 if mode!='selected' and policy!=old['lock']['preserve']:return 'policy'
 for name,before in old['watched'].items():
  if mode in ['selected','selectedPolicy'] and before[0]!='file':continue
  now=inspect(r,name)
  if mode=='semantic':
   now=semantic(r,name,now,policy);before=old['inputs'][name]
  elif mode!='complete':now=now[:2];before=before[:2]
  if now!=before:return name
 return None
def reuse(r,cached,policy):
 # Never validate a historical, incomplete observation set with new rules.
 if cached is None:return 'cold'
 if cached.get('schema')!=2:return 'resolver-schema'
 return check(r,cached,policy,'semantic')
layouts=['base','noise','empty-dir','same-B','older-B','older-shared','near-file','file-before-dir','extensionless','fallback','same-link','main','byte-change','shadow-index','manifest-noise','retarget']
modes=['selected','selectedPolicy','allProbes','complete','semantic']
cases={};rows=[];counter={}
env={'PATH':os.environ['PATH'],'LANG':'C','TZ':'UTC'}
with TemporaryDirectory() as td:
 for layout in layouts:
  r=Path(td)/layout;r.mkdir();fixture(r,layout)
  for preserve in (False,True):
   key=layout+('/logical' if preserve else '/real')
   cmd=['node','--no-global-search-paths']+(['--preserve-symlinks'] if preserve else [])+['oracle.mjs',str(r)]
   oracle=json.loads(sp.check_output(cmd,env=env))
   built,code=build(r,preserve)
   assert built['lock']['paths']==oracle['paths'] and built['observed']==oracle['result'],(key,built['lock'],oracle)
   cases[key]=dict(**built,oracle=oracle)
   (dest/(built['js']+'.js')).write_text(code)
 for a,b in itertools.permutations(cases,2):
  old,new=cases[a],cases[b]
  transition=dict(start=a,end=b,lockChanged=old['lock']!=new['lock'],outputChanged=old['js']!=new['js'],behaviorChanged=old['observed']!=new['observed'],arms={})
  for mode in modes:
   reason=check(Path(td)/b.split('/')[0],old,new['lock']['preserve'],mode)
   chosen=new if reason else old
   stale=chosen['lock']!=new['lock']
   bad=chosen['observed']!=new['observed']
   wrong=chosen['js']!=new['js']
   if mode in ['complete','semantic']:assert not (stale or bad or wrong),(a,b,reason)
   transition['arms'][mode]=[reason,stale,bad,wrong]
  rows.append(transition)
 # Additional disproof after the original 992 cases. Recreate the missing
 # fallback probes with legacy=True, then show invalidation AND cold refusal.
 challenges=[]
 for flag,place in [(True,'B'),(False,'store/shared'),(False,'store')]:
  r=Path(td)/('holdout'+str(len(challenges)))
  r.mkdir();fixture(r,'base')
  original=build(r,flag,legacy=True)[0]
  fixed=build(r,flag)[0]
  rel=place+'/node_modules/ms/index.json'
  dep=r/rel;dep.parent.mkdir(parents=True);dep.write_text('{"label":"not a callable duration parser"}\n')
  cmd=['node','--no-global-search-paths']+(['--preserve-symlinks'] if flag else [])+['holdout.mjs',str(r)]
  observed=json.loads(sp.check_output(cmd,env=env))
  miss=check(r,original,flag,'semantic')
  invalidate=reuse(r,fixed,flag)
  assert reuse(r,original,flag)=='resolver-schema'
  assert observed==dict(child=rel,type='object') and miss is None and invalidate==rel
  assert original['lock']==fixed['lock'] and original['lock']['paths'][1][1]!=rel
  try:build(r,flag)
  except Unsupported as e:assert str(e)==rel
  else:raise AssertionError('unsupported JSON fallback accepted')
  challenges.append(dict(preserve=flag,node=observed,priorChild=original['lock']['paths'][1][1],
        formerInvalidation=miss,oldSchema=reuse(r,original,flag),correctedInvalidation=invalidate,cold='blocked'))
 emit(dest/'holdout.json',challenges)
 # Use one mutable project path. Release attempts cannot replace approved edges.
 chain=[]
 project=Path(td)/'live'
 approved=cases['base/logical']['lock']
 cached=None
 for step in ['base/logical','noise/logical','empty-dir/logical','manifest-noise/logical',
              'same-B/logical','older-B/logical','base/logical','base/real','retarget/real',
              'retarget/logical','base/logical','main/logical','byte-change/logical','base/logical']:
  layout,flag=step.split('/')
  if project.exists():shutil.rmtree(project)
  project.mkdir();fixture(project,layout)
  reason=reuse(project,cached,flag=='logical')
  if reason:cached,code=build(project,flag=='logical')
  # Run the chosen artifact again even on a hit. Cold graph only used as oracle.
  actual=run(code)
  cold=cases[step]
  assert actual==cold['oracle']['result'] and cached['lock']==cold['lock'] and sha(code.encode())==cold['js']
  release=cached['lock']==approved
  assert release==(cold['lock']==approved)
  chain.append(dict(step=step,rebuild=reason,approved=release,js=cached['js'],actual=actual))
 emit(dest/'chain.json',chain)
 # Recheck across a physically different temporary directory for reproducibility.
 with TemporaryDirectory() as alt:
  for k,v in cases.items():
   lay,flag=k.split('/')
   r=Path(alt)/lay
   if not r.exists():r.mkdir();fixture(r,lay)
   assert build(r,flag=='logical')[0]=={key:val for key,val in v.items() if key!='oracle'}
for mode in modes:
 v=[x['arms'][mode] for x in rows]
 counter[mode]=dict(hits=sum(x[0] is None for x in v),wrongLock=sum(x[1] for x in v),wrongBehavior=sum(x[2] for x in v),wrongBundle=sum(x[3] for x in v),unneededRebuilds=sum(bool(q[0]) and not x['lockChanged'] for q,x in zip(v,rows)))
by={(x['start'],x['end']):x for x in rows}
def edge(a,b,mode):return by[a,b]['arms'][mode]
base='base/logical'
assert edge(base,'noise/logical','semantic')==[None,False,False,False]
assert edge(base,'older-B/logical','selectedPolicy')[2]
assert edge('base/real','retarget/real','allProbes')[2]
assert edge('base/real',base,'selected')[2]
assert cases[base]['observed']['values']==cases['same-B/logical']['observed']['values']
assert edge(base,'same-B/logical','selectedPolicy')[2]
assert set(cases[base]['lock']['files'].values())==set(cases['older-B/logical']['lock']['files'].values())
assert cases[base]['observed']['values'][1][1]==604800000 and cases['older-B/logical']['observed']['values'][1][1] is None
assert len(rows)==992 and len(by)==992
assert any(x['approved'] for x in chain) and any(not x['approved'] for x in chain)
summary=dict(chainSteps=len(chain),chainHits=sum(x['rebuild'] is None for x in chain),chainBlocked=sum(not x['approved'] for x in chain),node=sp.check_output(['node','-v'],env=env,text=True).strip(),jsc=version,python=sys.version.split()[0],layouts=len(layouts),clean=len(cases),pairs=len(rows),changed=sum(x['lockChanged'] for x in rows),behaviorChanged=sum(x['behaviorChanged'] for x in rows),distinctBundles=len({v['js'] for v in cases.values()}),results=counter)
emit(dest/'summary.json',summary);emit(dest/'graphs.json',cases);emit(dest/'transitions.json',rows)
print(summary)
