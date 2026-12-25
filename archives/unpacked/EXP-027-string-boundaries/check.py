from pathlib import Path
import ctypes as c, json, subprocess, sys, hashlib, platform
def cmd(*args,src=''):
 return subprocess.run(args,text=True,input=src,capture_output=True,check=True).stdout.strip()
def js_core(src):
 lib=c.CDLL('libjavascriptcoregtk-4.1.so.0')
 def fn(name,ret,*params):
  f=getattr(lib,'jsc_'+name);f.argtypes=params;f.restype=ret;return f
 ptr=c.c_void_p
 ctx=fn('context_new',ptr)()
 val=fn('context_evaluate',ptr,ptr,c.c_char_p,c.c_ssize_t)(ctx,src.encode(),-1)
 ex=fn('context_get_exception',ptr,ptr)(ctx)
 if ex:raise RuntimeError(fn('exception_get_message',c.c_char_p,ptr)(ex).decode())
 return '.'.join(str(fn('get_'+x+'_version',c.c_uint)()) for x in ['major','minor','micro']),json.loads(fn('value_to_string',c.c_char_p,ptr)(val).decode())
# Python surrogateescape preserves each invalid byte individually.
def oracle(b):
    result=[];i=0
    for c in b.decode('utf8','surrogateescape'):
        invalid=0xdc80<=ord(c)<=0xdcff
        result.append([i,65533 if invalid else ord(c)])
        i+=1 if invalid else len(c.encode())
    assert i==len(b)
    return result
x=[b'']+[bytes([i]) for i in range(256)]+[i.to_bytes(2,'big') for i in range(65536)]
z=set(s.encode() for s in ['é雪a','\ufeff7','\ufeff\ufeff7','\ufeff','a\ufeff7','é','e\u0301','שלום🎬','\ufffd7','\x007','\U0010ffff'])
for lead in (224,225,237,239,240,241,244,245):
 for a in (0,127,128,143,144,159,160,191,192,255):
  for b in (65,128,191,192):
   for tail in (b'',b'A',b'\x80',b'\xbf',b'\xc0'):z.add(bytes([lead,a,b])+tail)
x+=sorted(b for b in z if len(b)>2)
hexes=[b.hex() for b in x]
ref=[oracle(b) for b in x]
cases=json.dumps(hexes,separators=(',',':'))
if sys.argv[1:]==['--native']:
    native=cmd('go','run','range.go',src='\n'.join(hexes)+'\n')
    assert [json.loads(line) for line in native.splitlines()]==ref
    print('Native comparator matched',len(ref),'rows',cmd('go','version'))
    sys.exit(0)
source=Path('bridge.mjs').read_text().replace('export function','function')+"""
function run(xs){
 let splits=0;
 const rows=xs.map(h=>{
   const a=Uint8Array.from(h.match(/../g)||[],s=>parseInt(s,16));
   const r=Array.from(goRange([a]));
   function eq(parts){
     if(JSON.stringify(Array.from(goRange(parts)))!==JSON.stringify(r))throw Error(h);
     splits++;
   }
   for(let j=0;j<=a.length;j++)eq([a.subarray(0,j),a.subarray(j)]);
   eq(Array.from(a,b=>[b]));return r
 });
 return JSON.stringify({rows,splits})
}
run("""+cases+")"
v=json.loads(cmd('node','-p',src=source))
jver,j=js_core(source)
assert v==j and v['rows']==ref
assert oracle('é雪a'.encode())==[[0,233],[2,38634],[5,97]]
print(json.dumps(dict(python=platform.python_version(),node=cmd('node','-v'),v8=cmd('node','-p','process.versions.v8'),jsc=jver,inputs=len(x),partitionsPerEngine=j['splits'],casesHash=hashlib.sha256(cases.encode()).hexdigest(),oracleHash=hashlib.sha256(json.dumps(ref).encode()).hexdigest(),engineAndOracleDifferences=0)))
print(cmd('node','transport.mjs',src=cases))
