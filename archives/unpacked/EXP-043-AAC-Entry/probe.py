import sys,subprocess as sp,json,hashlib,re,struct,tempfile,os
from pathlib import Path as P
import numpy as np
import gst
if not __debug__:raise RuntimeError('enable assertions')
sha=lambda b:hashlib.sha256(b).hexdigest()
U=lambda *v:struct.pack('>'+'I'*len(v),*v)
def box(name,b):return U(len(b)+8)+name.encode()+b
def cut(packets,first,stop):
 # Single track, constant duration, no CTS, explicit sizes. Reuse original init.
 data=packets[first:stop]
 assert first>=0 and len(data)==stop-first
 def moof(offset):
  return box('moof',box('mfhd',U(0,1))+box('traf',box('tfhd',U(0x20038,1,1024,len(data[0]),0x2000000))+box('tfdt',U(0x1000000,0,first*1024))+box('trun',U(0x201,len(data),offset,*map(len,data)))))
 return moof(len(moof(0))+8)+box('mdat',b''.join(data))
anomalies=[]
def decode(b,rate):
 P('fixture.mp4').write_bytes(b)
 proc=sp.run(['ffmpeg','-v','info','-nostdin','-copyts','-threads','1','-i','fixture.mp4','-af','aformat=sample_fmts=s16,ashowinfo','-c:a','pcm_s16le','-f','s16le','pipe:'],capture_output=True,check=True,timeout=10)
 ff=[(int(a),int(n)) for a,n in re.findall(r' pts:(-?\d+) .*?nb_samples:(\d+)',proc.stderr.decode())]
 rows,pcm=gst.probe('file')
 if rows[0][2]==1 and rows[0][-1]==4 and abs(rows[0][3]-rows[1][3])<=1:
  anomalies.append([sha(b),rows[:2],pcm[:4].hex()])
  rows=rows[1:];pcm=pcm[4:]
 assert all(row[-1]==4*round(row[2]*rate/1e9) for row in rows),rows[:2]
 gs=[(round(row[3]*rate/1e9),round(row[2]*rate/1e9)) for row in rows]
 out={}
 for tag,frames,body in [('ff',ff,proc.stdout),('gst',gs,pcm)]:
  assert frames and sum(n for _,n in frames)*4==len(body),(tag,frames[:3],frames[-2:],len(body))
  assert all(abs(a+n-b)<=0 for (a,n),(b,_) in zip(frames,frames[1:])),(tag,frames)
  out[tag]=(frames[0][0],np.frombuffer(body,dtype='<i2').reshape(-1,2))
 return out
def compare(ref,t,n):
 a,x=ref['ff'];b,y=ref['gst']
 start=max(a,b,t);end=min(a+len(x),b+len(y),start+n)
 if end-start<1024:return None
 r=x[start-a:end-a].astype(float)
 q=y[start-b:end-b].astype(float)
 return [start,end,round(float(np.linalg.norm(q-r)/np.linalg.norm(r)),8)]
def run(d,out):
 init=(d/'init.mp4').read_bytes()
 segs=[p.read_bytes() for p in sorted(d.glob('*.m4s'),key=lambda p:int(p.stem[1:]))]
 full=init+b''.join(segs)
 meta=json.loads(sp.check_output(['ffprobe','-v','error','-i','pipe:0','-show_packets','-show_streams','-of','json'],input=full))
 stream=meta['streams'][0];rate=int(stream['sample_rate'])
 assert stream['profile']=='LC' and stream['channels']==2 and stream['time_base']=='1/'+str(rate)
 packets=[];starts=[];pos=len(init)
 for seg in segs:
  starts.append(len(packets))
  q=seg.index(b'tfdt')
  assert seg[q+4]==1 and int.from_bytes(seg[q+8:q+16],'big')==len(packets)*1024
  for p in meta['packets']:
   a=int(p['pos']);z=a+int(p['size'])
   if pos<=a<pos+len(seg):
    assert z<=pos+len(seg) and p['pts']==(len(packets)-1)*1024
    packets.append(full[a:z])
  pos+=len(seg)
 assert len(packets)==len(meta['packets'])
 anomalies.clear();ref=decode(full,rate)
 print(d.name,'full',[(k,v[0],len(v[1])) for k,v in ref.items()],flush=True)
 result={'anomalies':anomalies,'cross':compare(ref,0,rate),'rate':rate,'full':sha(full),'reference':{k:[v[0],len(v[1]),sha(v[1])] for k,v in ref.items()},'cuts':[]}
 for j in range(1,9):
  t=(rate*1001*j+999)//1000
  i=1+t//1024
  assert starts[j-1]<i+1 and i+6<len(packets)
  record={'j':j,'sample':t,'packet':i,'ordinalStart':(starts[j]-1)*1024,'previousBytes':len(segs[j-1]),'cases':{}}
  cases={'ordinal':segs[j],'previous':segs[j-1]+segs[j]}
  for h in [0,1,2,4]:
   cases[str(h)]=cut(packets,i-h,i+6)
  wrong=packets.copy();wrong[i-1]=packets[i-12]
  cases['wrong']=cut(wrong,i-1,i+6)
  for label,body in cases.items():
   measured=decode(init+body,rate)
   row={'cross':compare(measured,t,4096),'bytes':len(body),'sha256':sha(init+body)}
   for tag,(start,v) in measured.items():
    base,r=ref[tag]
    a=t-start;b=t-base
    scores=[]
    for h in range(4):
     x=a+h*1024;y=b+h*1024
     if x<0 or x+1024>len(v):scores.append(None);continue
     target=r[y:y+1024].astype(float)
     delta=v[x:x+1024]-target
     scores.append([round(float(np.linalg.norm(delta)/np.linalg.norm(target)),9),int(abs(delta).max()),int(np.count_nonzero(delta))])
    row[tag]=dict(start=start,frames=len(v),hash=sha(v),windows=scores)
   record['cases'][label]=row
  result['cuts'].append(record)
  print(d.name,j,t,[(k,r['ff']['start']-t,r['gst']['start']-t)for k,r in record['cases'].items()][:4],flush=True)
  (out/(d.name+'.json')).write_text(json.dumps(result,indent=1)+'\n')
if __name__=='__main__':
 root=P(sys.argv[1]).resolve();out=P(sys.argv[2]).resolve();out.mkdir()
 with tempfile.TemporaryDirectory() as tmp:
  before=os.getcwd()
  try:
   os.chdir(tmp)
   for name in ['tone','noise','mix']:run(root/name,out)
  finally:os.chdir(before)
