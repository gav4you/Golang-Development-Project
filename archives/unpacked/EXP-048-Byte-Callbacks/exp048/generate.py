from pathlib import Path as P
import json,sys,re,posixpath,zlib,hashlib
out=P(sys.argv[1]);out.mkdir()
def read(name):return P(name).read_text()
b=P('seed/gopher.js').read_bytes()
assert hashlib.sha256(b).hexdigest()=='6f988bb651800482e3c38fc1bce80fb8f019698197493dde6c413a254ffd4223'
launch='$go($mainPkg.$init, []);'
assert b.count(launch.encode())==1
src=b.decode().replace(launch,read('hook.js'))
(out/'runtime.js').write_text('"use strict";if(typeof TextDecoder==="undefined")globalThis.fs={};if(typeof self==="undefined")globalThis.self=globalThis;if(typeof console==="undefined")globalThis.console={log(){}};\n'+src+'\n'+read('bytes.js'))
# Closed fixture set, not a general npm resolver.
table=[]
for f in sorted(P('vendor/lib').rglob('*.js')):
 k=str(f.relative_to('vendor/lib'))
 deps={x:posixpath.normpath(posixpath.join(posixpath.dirname(k),x+'.js')) for x in re.findall(r"^var .*?require\('([.][^']+)'\)",f.read_text(),re.M)}
 assert all((P('vendor/lib')/v).is_file() for v in deps.values())
 table.append(json.dumps(k)+':[function(module,exports,require){\n'+f.read_text()+'\n},'+json.dumps(deps)+']')
cue=P('seed/cue.bin').read_bytes()
z=P('seed/cue.z').read_bytes()
assert zlib.decompress(z)==cue and len(cue)==3208
(out/'source.js').write_text('globalThis.WebAssembly=undefined;\nconst blocks={'+',\n'.join(table)+'};\nconst packed='+json.dumps(list(z))+';\nconst truth='+json.dumps(list(cue))+';\n'+read('source.js'))

for f in [*P('browser').glob('*'),P('receive.js')]:
 (out/f.name).write_bytes(f.read_bytes())
