import engine,json,sys
from pathlib import Path as P
out=P(sys.argv[1])
def jsbytes(name):return 'fromHex("'+(out/name).read_bytes().hex()+'")'
code="""(()=>{function fromHex(s){const b=new Uint8Array(s.length/2);for(let i=0;i<b.length;i++)b[i]=parseInt(s.slice(i*2,i*2+2),16);return b}
"""+P('bridge.js').read_text()+"""
const y=new Float32Array("""+jsbytes('f32')+""".buffer)
const want="""+jsbytes('tile32')+"""
const actual=new Uint8Array(tile(y,32).buffer)
let wrong=0
for(let i=0;i<actual.length;i++)if(actual[i]!==want[i])wrong++
if(want.length!==actual.length||wrong)throw Error('bytes')
return [actual.length,wrong]})()"""
print(engine.version,engine.run(code))
