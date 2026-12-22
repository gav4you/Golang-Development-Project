"""Small test-only GStreamer 1.x LP64 probe. Trusted fMP4 inputs, no rendering."""
import ctypes as c,hashlib,sys,json,os
from pathlib import Path
u=c.c_uint64;p=c.c_void_p;i=c.c_int
gst=c.CDLL('libgstreamer-1.0.so.0')
app=c.CDLL('libgstapp-1.0.so.0')
def fn(name,ret,*args,lib=gst):
 f=getattr(lib,'gst_'+name);f.restype=ret;f.argtypes=args
 return f
fn('init',None,p,p)(None,None)
version=fn('version_string',c.c_char_p)().decode()
assert c.sizeof(p)==8 and version.startswith('GStreamer 1.')
parse=fn('parse_launch',p,c.c_char_p,p)
get=fn('bin_get_by_name',p,p,c.c_char_p)
state=fn('element_set_state',i,p,i)
pull=fn('app_sink_try_pull_sample',p,p,u,lib=app)
eos=fn('app_sink_is_eos',i,p,lib=app)
buffer=fn('sample_get_buffer',p,p)
segment=fn('sample_get_segment',p,p)
time=fn('segment_to_stream_time_full',i,p,i,u,p)
running=fn('segment_to_running_time_full',i,p,i,u,p)
size=fn('buffer_get_size',u,p)
extract=fn('buffer_extract',u,p,u,p,u)
unref=fn('mini_object_unref',None,p)
release=fn('object_unref',None,p)
class Mini(c.Structure):
 _fields_=[('type',u),('ref',i),('lockstate',i),('flags',i),('copy',p),('dispose',p),('free',p),('priv',i),('ptr',p)]
class B(c.Structure):
 _fields_=[('mini',Mini),('pool',p),('pts',u),('dts',u),('duration',u)]
assert B.pts.offset==72
def convert(f,seg,pts):
 x=u();sign=f(seg,3,pts,c.byref(x))
 return sign*x.value if sign else None
def probe(source,parser=True):
 source={'file':'filesrc location=fixture.mp4','queue':'filesrc location=fixture.mp4 ! queue','pipe':'fdsrc fd=0'}[source]
 pipeline=parse((source+' ! qtdemux'+(' ! aacparse' if parser else '')+' ! faad ! audio/x-raw,format=S16LE,channels=2 ! appsink name=out sync=false max-buffers=4').encode(),None)
 assert pipeline
 sink=get(pipeline,b'out')
 assert sink
 rows=[];pcm=bytearray()
 try:
  assert state(pipeline,4)!=0
  while True:
   sample=pull(sink,3000000000)
   if not sample:
    if not eos(sink):raise RuntimeError('no sample, no EOS')
    break
   try:
    b=buffer(sample);seg=segment(sample)
    info=B.from_address(b)
    n=size(b);assert 0<n<5000000
    buf=c.create_string_buffer(n)
    assert extract(b,0,buf,n)==n
    pcm.extend(buf.raw);rows.append([info.pts,info.dts,info.duration,convert(time,seg,info.pts),convert(running,seg,info.pts),hashlib.sha256(buf.raw).hexdigest(),n])
   finally:unref(sample)
 finally:
  state(pipeline,1);release(sink);release(pipeline)
 return rows,pcm
