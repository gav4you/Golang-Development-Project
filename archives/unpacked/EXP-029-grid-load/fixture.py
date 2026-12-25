from pathlib import Path
import hashlib,json,math,struct
n=1024
coords=bytearray()
for z in range(n+1):
 for x in range(n+1):
  coords.extend(struct.pack('<3f',x/n,.05*math.sin(.04*x)*math.cos(.04*z),z/n))
h=hashlib.sha256(coords)
for z in range(n):
 for x in range(n):
  a=z*(n+1)+x
  b=a+n+1
  h.update(struct.pack('<6I',a,b,a+1,a+1,b,b+1))
scene=json.loads(Path(__file__).with_name('scene.json').read_text())
assert h.hexdigest()==scene['sha256'] and len(coords)==scene['position_bytes']
Path('positions.bin').write_bytes(coords)
