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
out=[];counts={}
for policy in ['default','preserve']:
 d=Path(sys.argv[1])/policy
 data=json.loads((d/'results.json').read_text())
 for r in data['rows']:
  for a in r['arms']:
   src=(d/a['file']).read_bytes()
   assert hashlib.sha256(src).hexdigest()==a['sha256']
   result=run((d/'probe.js').read_text()+'('+src.decode()+')')
   assert result==a['result'] and (result==r['oracle'])==a['ok']
   out.append([policy,r['kind'],a['mode'],result])
   counts[a['mode']]=counts.get(a['mode'],0)+int(not a['ok'])
assert counts=={'duplicate':0,'digest':10,'inode':5,'alwaysReal':3,'perCaller':7,'split':0}
print(version,len(out),counts)
(Path(sys.argv[1])/'jsc.json').write_text(json.dumps({'version':version,'errors':counts,'runs':out},indent=2)+'\n')
tags=Path(sys.argv[1])/'tags'
tagresults={p.stem:run(p.read_text()) for p in sorted(tags.glob('*.js'))}
ref=json.loads((tags/'observed.json').read_text())
assert len(tagresults)==5 and all(v==ref[k] for k,v in tagresults.items())
(tags/'jsc.json').write_text(json.dumps(tagresults,indent=2)+'\n')
print('Template controls matched across both engines')
