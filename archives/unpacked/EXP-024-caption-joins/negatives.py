"""Mutate a disposable copy of the second default segment and demand rejection."""
import tempfile,shutil
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
import verify
with tempfile.TemporaryDirectory() as t:
    d=Path(t)/'case'
    shutil.copytree('evidence/default',d)
    f=d/'fixed1.vtt'
    good=f.read_text()
    verify.evaluate(d)
    blocks=good.strip().split('\n\n')
    for name,bad in {
      'omitted carry':good.replace(blocks[1]+'\n\n',''),
      'clipped start':good.replace('00:00:00.250','00:00:01.000'),
      'duplicate':good+'\n'+blocks[-1]+'\n',
      'altered text':good.replace('שלושה','שני'),
      'one tick shift':good.replace('MPEGTS:217920','MPEGTS:217921'),
      'wrong epoch':good.replace('MPEGTS:217920','MPEGTS:127920')
    }.items():
        assert bad!=good
        f.write_text(bad)
        try:verify.evaluate(d)
        except AssertionError: print('Rejected',name)
        else:raise RuntimeError(name)
import subprocess as sp
def dump(path):
    return sp.check_output(['ffprobe','-loglevel','error','-show_entries','packet=pts,duration,data_hash','-show_data_hash','sha256','-of','csv=p=0',path])
assert dump('duplicate.vtt')==dump('evidence/default/fixed1.vtt')
print('Packet fields alone hid the duplicate.')
