from pathlib import Path as P
import ctypes as c,sys,json
lib=c.CDLL('libjavascriptcoregtk-4.1.so.0')
p=c.c_void_p
def fn(name,r,*args):
 f=getattr(lib,name);f.restype=r;f.argtypes=args;return f
group=fn('JSContextGroupCreate',p)()
new=fn('JSGlobalContextCreateInGroup',p,p,p)
a,b=new(group,None),new(group,None)
mk=fn('JSStringCreateWithUTF8CString',p,c.c_char_p)
release=fn('JSStringRelease',None,p)
evaljs=fn('JSEvaluateScript',p,p,p,p,p,c.c_int,c.POINTER(p))
def string(ctx,val):
 s=fn('JSValueToStringCopy',p,p,p,p)(ctx,val,None)
 buf=c.create_string_buffer(1000000)
 n=fn('JSStringGetUTF8CString',c.c_size_t,p,p,c.c_size_t)(s,buf,len(buf))
 release(s);assert 0<n<len(buf)
 return buf.value.decode()
def ev(ctx,src):
 s=mk(src.encode());err=p()
 v=evaljs(ctx,s,None,None,1,c.byref(err));release(s)
 if err.value:raise RuntimeError(string(ctx,err))
 return v
d=P(sys.argv[1])
try:
 src=(d/'source.js').read_text()
 other=ev(b,src+'\ncreateInput')
 key=mk(b'other');err=p()
 fn('JSObjectSetProperty',None,p,p,p,p,c.c_uint,c.POINTER(p))(a,fn('JSContextGetGlobalObject',p,p)(a),key,other,0,c.byref(err))
 release(key);assert not err.value
 ev(a,src);ev(a,(d/'runtime.js').read_text())
 res=string(a,ev(a,P('matrix.js').read_text()))
 (d/'jsc.json').write_text(json.dumps(json.loads(res),indent=1)+'\n')
 print('JSC','.'.join(str(fn('jsc_get_'+x+'_version',c.c_uint)()) for x in ['major','minor','micro']))
finally:
 for ctx in (a,b):fn('JSGlobalContextRelease',None,p)(ctx)
 fn('JSContextGroupRelease',None,p)(group)
