from pathlib import Path as P
import tempfile,sys,subprocess as sp,json,hashlib
dst=P(sys.argv[1]);dst.mkdir()
script=P('gst.py').resolve()
def run(args,body=None):
 return json.loads(sp.check_output(args,cwd=temp,input=body,timeout=12))
with tempfile.TemporaryDirectory() as temp:
 for d in sorted([*P('seed').iterdir(),*P('extra').iterdir()]):
  segs=[(d/f'v{j}.m4s').read_bytes() for j in range(3)]
  raw={}
  for key,b in zip(['first','middle','last','full'],segs+[b''.join(segs)]):
   data=(d/'init.mp4').read_bytes()+b
   (P(temp)/'fixture.mp4').write_bytes(data)
   row={'sha':hashlib.sha256(data).hexdigest()}
   for mode in ['file','pipe']:
    p=run(['ffprobe','-v','error','-i','pipe:0' if mode=='pipe' else 'fixture.mp4','-show_packets','-show_entries','packet=pts,dts,duration,data_hash','-show_data_hash','sha256','-of','json'],data if mode=='pipe' else None)
    row['ff'+mode]=[[x['pts'],x['dts'],x['duration'],x['data_hash'].split(':')[1]]for x in p['packets']]
   for mode in ['file','queue','pipe']:
    ver,x=run([sys.executable,'-B',str(script),mode],data if mode=='pipe' else None)
    row['gst'+mode]=x;row['version']=ver
   raw[key]=row
  (dst/(d.name+'.json')).write_text(json.dumps(raw,sort_keys=True,indent=1)+'\n')
  print(d.name,[(k,[len(x['gst'+m]) for m in ['file','queue','pipe']])for k,x in raw.items()],flush=True)
