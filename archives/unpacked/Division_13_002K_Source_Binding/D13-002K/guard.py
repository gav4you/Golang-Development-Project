import sys,shutil,subprocess,json,tempfile
from pathlib import Path as P
if not __debug__:raise RuntimeError()
from edits import mutate
def files(root):return {str(p.relative_to(root)):p.read_bytes() for p in root.rglob('*') if p.is_file()}
base=P('app');orig=files(base);records=[]
for case in [0,2,3,4,7,16,32,33,'js','rename','delete','comment','embed','tool','bundle','symlink','extra','after']:
 with tempfile.TemporaryDirectory() as tmp:
  a=P(tmp)/'app';d=P(tmp)/'stage'
  shutil.copytree(base,a)
  s=a/'j/prior/base/seed/src'
  r=s/'registry/r.go'
  if case=='rename':r.rename(r.with_name('other.go'))
  elif case=='delete':r.unlink()
  elif case=='comment':r.write_text(r.read_text()+'// comment only\n')
  elif case=='embed':(a/'j/prior/base/cmd/split/ui.js').write_text('changed')
  elif case=='tool':(a/'selection.js').write_text('changed')
  elif case=='bundle':(s.parent/'div13.js').write_text('changed')
  elif case=='symlink':
   (P(tmp)/'same').write_bytes(r.read_bytes());r.unlink();r.symlink_to(P(tmp)/'same')
  elif case=='extra':(s/'registry/z.go').write_text('package registry\nfunc init(){InstallP()}\n')
  elif case!='after':mutate(s,case)
  old=all((a/p).is_file() and (a/p).read_bytes()==b for p,b in orig.items())
  p=subprocess.run(['sh','freeze.sh',a,d],capture_output=True)
  ok=p.returncode==0
  assert ok==(case in [0,'after']) and ok==(d/'accepted').exists()
  if case=='after':mutate(s,3)
  if ok:assert files(d/'tree')==orig
  records.append(dict(case=case,listedFilesMatched=old,accepted=ok,checkedCopyOriginal=ok and files(d/'tree')==orig,liveDiffers=files(a)!=orig,diagnostic=p.stderr.decode().strip()))
P(sys.argv[1]).write_text(json.dumps(records,indent=1)+'\n')
print('cases',len(records),'rejected',sum(not r['accepted'] for r in records),'listed-only holes',[r['case']for r in records if r['listedFilesMatched'] and not r['accepted']])
