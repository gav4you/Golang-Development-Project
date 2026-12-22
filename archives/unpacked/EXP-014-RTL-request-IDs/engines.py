import gi,json,ctypes as c,ctypes.util as cu,collections,sys
gi.require_version('Pango','1.0')
gi.require_version('PangoCairo','1.0')
from gi.repository import Pango as P,PangoCairo as PC
lib=cu.find_library('icuuc')
icu=c.CDLL(lib)
def fn(name,restype,*args):
 f=getattr(icu,name+'_'+lib.split('.')[-1]);f.restype=restype;f.argtypes=list(args);return f
ptr=c.c_void_p;int32=c.c_int32;byte=c.c_uint8
getver=fn('u_getVersion',None,ptr);version=(byte*4)();getver(version)
op=fn('ubidi_open',ptr); close=fn('ubidi_close',None,ptr)
setpara=fn('ubidi_setPara',None,ptr,ptr,int32,byte,ptr,ptr)
vis=fn('ubidi_getVisualMap',None,ptr,ptr,ptr)
def visual(s,rtl):
 assert all(ord(k)<65536 for k in s)
 u=(c.c_uint16*len(s))(*map(ord,s));m=(int32*len(s))();err=int32();o=op();assert o
 try:
  setpara(o,u,len(s),rtl,None,c.byref(err));assert err.value<=0
  vis(o,m,c.byref(err));assert err.value<=0
  assert sorted(m)==list(range(len(s)))
  return list(m)
 finally:close(o)
ctx=PC.FontMap.get_default().create_context()
font='DejaVu Sans Mono 14'
def positions(s,rtl,width):
 ctx.set_base_dir(P.Direction.RTL if rtl else P.Direction.LTR)
 l=P.Layout.new(ctx);l.set_auto_dir(False);l.set_font_description(P.FontDescription.from_string(font))
 l.set_width(width*P.SCALE if width else -1);l.set_wrap(P.WrapMode.WORD_CHAR);l.set_text(s,-1)
 coords=[];offset=0
 for ch in s:
  r=l.index_to_pos(offset);coords.append((r.y,2*r.x+r.width));offset+=len(ch.encode())
 return coords,l.get_pixel_size()[0]
def assess(sequence,start,id):
 order=[i-start for i in sequence if start<=i<start+len(id)]
 assert sorted(order)==list(range(len(id)))
 return ''.join(id[i] for i in order)
