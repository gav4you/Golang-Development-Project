from pathlib import Path as P
import sys,json,hashlib,struct,shutil
sha=lambda b:hashlib.sha256(b).hexdigest()
base=P('j/site/both/preview')
pin='5684c50a4cdffc4d0076b7c2eb706919ee32d61fcd98043bbbaf13f4b35c9b69'
name='course-'+pin+'.js'
orig=(base/name).read_bytes()
assert sha(orig)==pin
raw=(base/'course/1/index.html').read_text()
def code(mode):
 a,b=orig.decode().split('export async function visit(course,pin){')
 end='  const reply=await fetch(url,'+b.split('  const reply=await fetch(url,')[1]
 front=P('selection.js').read_text()
 store='  seen.set(course,head);\n'
 if mode in ['catalog','route']:
  front=front.split('  const saved=seen.get(course);')[0]
 elif mode=='commit':
  front=front.replace(store,'')
  end=end.replace("  return 'committed';",store+"  return 'committed';")
 elif mode!='observe':raise ValueError(mode)
 if mode in ['commit','observe']:
  end=end.replace('  history.pushState', "  if(!validWindow(issued))return 'expired';\n  history.pushState")
 if mode=='catalog':
  front=front.replace("'heads/'+course+'.txt'","'all.txt'").replace('Uint8Array(112)','Uint8Array(1120000)').replace('decode(buf.subarray(0,used));',"decode(buf.subarray(0,used)).split('\\n')[course-1];")
 return (a+front+end).encode()
def make(c,v,script):
 nums=[sha(str(i).encode())for i in range((c-1)*100,c*100)]
 if v==2:nums[0]=sha((str((c-1)*100)+'edit').encode())
 cues=struct.pack('>II',c,v)+bytes.fromhex(''.join(nums))
 old=raw.split('data-cues="')[1][:64]
 page=raw.replace('Course 1','Course '+str(c)).replace('in course 1<','in course '+str(c)+'<').replace('data-course="1"',f'data-course="{c}"').replace('data-revision="1"',f'data-revision="{v}"').replace(old,sha(cues)).replace(name,script).encode()
 return page,cues
def header(c,g,when,page):return f'{c} {g} {when} {sha(page)}'.encode()
def site(dst,n,v,g,when):
 assert 1<=n<=10000 and v in [1,2] and 1<=g<10**15 and 10**9<=when<10**10
 dst.mkdir();report=(dst/'downloads.jsonl').open('w')
 def put(path,b,why):
  p=dst/'public'/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
  assert p.read_bytes()==b
  print(json.dumps(dict(path=path,sha256=sha(b),bytes=len(b),why=why)),file=report)
 js=code('observe');script='course-'+sha(js)+'.js'
 put(script,js,'Open • shared startup and navigation')
 for c in range(1,n+1):
  for rev in [1,2]:
   page,cues=make(c,rev,script)
   put('cues-'+sha(cues)+'.bin',cues,f'Play • course {c} revision {rev}')
   if rev==v:
    put(f'course/{c}/index.html',page,'Open selected lessons')
    put(f'heads/{c}.txt',header(c,g,when,page),'In-document selection only')
 report.close()
def lab(d):
 d.mkdir();rows=[]
 for mode in ['catalog','route','commit','observe']:
  root=d/mode;root.mkdir()
  js=code(mode);script='course-'+sha(js)+'.js'
  (root/script).write_bytes(js)
  print(mode,script,len(js),flush=True)
  for v in [1,2]:
   page,b=make(1,v,script)
   (root/f'page{v}').write_bytes(page);(root/('cues-'+sha(b)+'.bin')).write_bytes(b)
   for g in [1,2,3,4,5,6]:
    (root/f'h{g}-{v}').write_bytes(header(1,g,1797757200+(g-1)*10,page))
  if mode=='catalog':
   lines=[]
   for c in range(1,10001):
    page,_=make(c,1,script)
    lines.append(header(c,1,1797757200,page))
    if c in (1,100,10000):(root/str(c)).write_bytes(b'\n'.join(lines))
  for c in [1,2]:
   for v,t in [(1,'preview'),(2,'upgrade')]:
    original,blob=make(c,v,name)
    assert original==(P('j/site/both')/t/f'course/{c}/index.html').read_bytes()
    assert blob==(base/('cues-'+sha(blob)+'.bin')).read_bytes()
if __name__=='__main__':
 if sys.argv[1]=='lab':lab(P(sys.argv[2]))
 else:site(P(sys.argv[1]),*map(int,sys.argv[2:]))
