from pathlib import Path
import ctypes as ct,json,sys,hashlib
lib=ct.CDLL('libjavascriptcoregtk-4.1.so.0')
p=ct.c_void_p
def fn(n,r,*args):
 f=getattr(lib,n);f.argtypes=args;f.restype=r;return f
new=fn('JSGlobalContextCreate',p,p)
end=fn('JSGlobalContextRelease',None,p)
string=fn('JSStringCreateWithUTF8CString',p,ct.c_char_p)
release=fn('JSStringRelease',None,p)
evaluate=fn('JSEvaluateScript',p,p,p,p,p,ct.c_int,ct.POINTER(p))
asstr=fn('JSValueToStringCopy',p,p,p,p)
copy=fn('JSStringGetUTF8CString',ct.c_size_t,p,ct.c_char_p,ct.c_size_t)
version='.'.join(str(fn('jsc_get_'+x+'_version',ct.c_uint)()) for x in ['major','minor','micro'])
def run(src):
 c=new(None);err=p()
 script=string(('globalThis.WebAssembly=undefined;globalThis.console={};JSON.stringify('+src+')').encode())
 try:
  value=evaluate(c,script,None,None,1,ct.byref(err))
  s=asstr(c,err.value or value,None);buf=ct.create_string_buffer(4096)
  copy(s,buf,len(buf));release(s)
  if err.value:raise ValueError(buf.value)
  return json.loads(buf.value)
 finally:release(script);end(c)
