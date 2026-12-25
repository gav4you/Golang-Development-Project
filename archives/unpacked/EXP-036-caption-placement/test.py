"""EXP-036. Closed WebVTT subset only. No browser, no network."""
import hashlib,json,re,subprocess as sp,sys,itertools,platform
from pathlib import Path
from fractions import Fraction
if not __debug__:raise SystemExit("enable assertions")
dest=Path(sys.argv[1]);dest.mkdir()
mod=1<<33
def run(*args):
 r=sp.run(args,capture_output=True,check=True)
 return r.stdout.decode(),re.sub(r'0x[0-9a-f]+','ADDRESS',r.stderr.decode())
def put(name,s):
 p=dest/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s);return p
def h(s):return 'SHA256:'+hashlib.sha256(s.encode()).hexdigest()
def ms(s):
 a,b,c=map(int,s.split('.')[0].split(':')[-3:] if s.count(':')==2 else ['0']+s.split('.')[0].split(':'))
 return ((a*60+b)*60+c)*1000+int(s.split('.')[1])
def stamp(n):return '00:00:%02d.%03d'%divmod(n,1000)
def parse(text):
 header,*blocks=text.rstrip('\n').split('\n\n')
 assert header.splitlines()[0]=='WEBVTT'
 entries=[]
 for block in blocks:
  key,times,payload=block.splitlines()
  a,b=times.split(' --> ');b,_,settings=b.partition(' ')
  assert ms(a)<ms(b) and key
  entries.append((key,ms(a),ms(b),payload,settings))
 return entries
def write(rows,head='WEBVTT'):
 return head+'\n\n'+'\n\n'.join(k+'\n'+stamp(a)+' --> '+stamp(b)+(' '+s if s else '')+'\n'+v for k,a,b,v,s in rows)+'\n'
def old(rows):return sorted(r[:4] for r in rows)
def guard(rows,expected):
 return len({r[0] for r in rows})==len(rows) and rows==expected
def probe(p):
 data,err=run('ffprobe','-v','warning','-show_packets','-show_data_hash','sha256','-of','json',p)
 return json.loads(data)['packets'],err
def fingerprint(q):
 meta={s['side_data_type']:s['data_hash'] for s in q['side_data_list']}
 return (meta['WebVTT ID'],q['pts'],q['pts']+q['duration'],q['data_hash'],meta.get('WebVTT Settings'))
def signature(r):
 k,a,b,v,s=r;return (h(k),a,b,h(v),h(s) if s else None)
def copy(p):
 return run('ffmpeg','-nostdin','-loglevel','warning','-i',p,'-map','0:s:0','-c:s','copy','-f','webvtt','-')
def video(layout):
 base=Path('input')/layout
 index=(base/'main.m3u8').read_text()
 start=0;out=[]
 for i,x in enumerate(re.findall(r'#EXTINF:([^,]+),',index)):
  end=start+int(Fraction(x)*1000)
  raw,_=run('ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,time_base:packet=pts,flags','-of','json',base/f'main{i}.ts')
  v=json.loads(raw);p=v['packets'];s=v['streams'][0]
  assert (s['width'],s['height'],s['time_base'])==(7680,4320,'1/90000')
  if not i:epoch=p[0]['pts']%mod
  anchor=p[0]['pts']%mod
  assert (anchor-epoch)%mod==start*90 and p[0]['flags'].startswith('K')
  assert len(p)*3000==(end-start)*90 and all((q['pts']-anchor)%mod==3000*j for j,q in enumerate(p))
  out.append((start,end,anchor));start=end
 assert start==3000
 return out
twins=parse(Path('input/twin.vtt').read_text())
center=('center',100,2500,'center','line:45% position:50% size:40% align:center')
original=parse(Path('input/cues.vtt').read_text())
pool=twins+[center]+original
isolated={}
for r in pool:
 path=put('single/'+r[0]+'.vtt',write([r]))
 packets,warning=probe(path)
 assert len(packets)==1 and fingerprint(packets[0])==signature(r)
 isolated[r[0]]=packets[0]
layouts={k:video(k) for k in ['default','wrap','two']}
records=[];mutations={}
for perm in itertools.permutations(twins+[center]):
 rows=list(perm)+original
 tag=''.join(r[0][0] for r in perm)
 reference=put(tag+'/source.vtt',write(rows))
 assert parse(reference.read_text())==rows
 for layout,periods in layouts.items():
  cache={};startclock=periods[0][2]
  for i,(start,end,anchor) in enumerate(periods):
   path=tag+'/'+layout+'/'+str(i)
   # Raw sidecar builder keeps full original blocks, no subtitle demux stage.
   blocks=reference.read_text().rstrip('\n').split('\n\n')[1:]
   keep=[]
   for block in blocks:
    x=block.splitlines()[1].split()
    if ms(x[0])<end and ms(x[2])>start:keep.append(block)
   head='WEBVTT\nX-TIMESTAMP-MAP=LOCAL:'+stamp(start)+',MPEGTS:'+str(anchor)
   raw=put(path+'.vtt',head+'\n\n'+'\n\n'.join(keep)+'\n')
   items=parse(raw.read_text())
   expected=[r for r in rows if r[1]<end and r[2]>start]
   assert guard(items,expected)
   # Check the time map as read, across 33-bit rollover.
   local,clock=re.search('LOCAL:([^,]+),MPEGTS:(\\d+)',raw.read_text()).groups()
   mapped=lambda v: ((int(clock)+(v-ms(local))*90-startclock+mod//2)%mod)-mod//2
   for r in items:
    assert [mapped(t) for t in r[1:3]]==[90*t for t in r[1:3]]
    assert signature(r)==fingerprint(isolated[r[0]])
    # Source IDs are stable and unique within this track revision.
    assert cache.setdefault(r[0],r)==r
   packets,warning=probe(raw)
   output,diagnostic=copy(raw)
   put(path+'-copy.vtt',output)
   copied=parse(output)
   assert [fingerprint(q) for q in packets]==[signature(r) for r in copied]
   def active(values,t):return sorted(r for r in values if r[1]<=t<r[2])
   failures=0
   for t in range(start,end):
    target=active(rows,t)
    assert active(items,t)==target==active(cache.values(),t)
    failures+=active(copied,t)!=target
   lost=[r[0] for r in expected if r not in copied]
   adjacent=tag[1]!='c'
   assert lost==([next(r[0] for r in perm[::-1] if r[0]!='center')] if adjacent else [])
   records.append(dict(tag=tag,layout=layout,index=i,required=len(expected),preserved=len(items),copy=len(copied),lost=lost,wrongMs=failures,ffprobe=warning,ffmpeg=diagnostic,sideData=[fingerprint(q) for q in packets]))
   # A 024-style comparison of ID, exact payload and timing misses misplaced captions.
   changed=[(k,a,b,v,twins[1][4] if k=='left' else twins[0][4] if k=='right' else s) for k,a,b,v,s in items]
   for name,bad in [('swappedSettings',changed),('settingsRemoved',[(*r[:4],'') for r in items]),('dropped',items[1:]),('duplicate',items+[items[-1]]),('changedText',[(*items[0][:3],'different',items[0][4])]+items[1:])]:
    test=parse(write(bad,head));entry=mutations.setdefault(name,dict(cases=0,weakAccepted=0,strongAccepted=0))
    entry['cases']+=1;entry['weakAccepted']+=old(test)==old(expected);entry['strongAccepted']+=guard(test,expected)
    if path=='lrc/default/0':put('mutations/'+name+'.vtt',write(bad,head))
  assert len(cache)==10
assert all(e['strongAccepted']==0 for e in mutations.values())
assert all(mutations[k]['weakAccepted']==48 for k in ['swappedSettings','settingsRemoved'])
# Change one property at a time. Do not repair by changing authored times or text.
controls={}
for label,right in [('same',twins[1]),('differentStart',(twins[1][0],101,*twins[1][2:])),('differentEnd',('right',100,2499,*twins[1][3:])),('differentText',('right',100,2500,'כן',twins[1][4])),('sameSettings',(*twins[1][:4],twins[0][4]))]:
 p=put('controls/'+label+'.vtt',write([twins[0],right]))
 out,warning=copy(p)
 controls[label]={'kept':[r[0] for r in parse(out)],'message':warning}
 assert len(parse(out))==(1 if label in ['same','sameSettings'] else 2)
summary=dict(versions=[run(tool,'-version')[0].splitlines()[0] for tool in ['ffmpeg','ffprobe']]+[platform.python_version()],layouts=layouts,segments=len(records),failedCopies=sum(bool(r['lost']) for r in records),required=sum(r['required'] for r in records),copied=sum(r['copy'] for r in records),preserved=sum(r['preserved'] for r in records),checkedMs=len(layouts)*6*3000,copyMismatchMs=sum(r['wrongMs'] for r in records),controls=controls,mutations=mutations)
put('single.json',json.dumps(isolated,indent=2)+'\n')
put('observations.json',json.dumps(records,indent=2)+'\n')
put('summary.json',json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,ensure_ascii=False))
