from pathlib import Path
import json,hashlib
from baseline import detect
def data(p):return json.loads(Path(p).read_text())
expected=data('injections.json')
rows=data('measured.json')
assert len(rows)==len(expected)==14
assert set(expected)=={Path(r['file']).stem for r in rows}
wrong=[];errors=[]
for r in rows:
 k=Path(r['file']).stem
 v,a,t=expected[k]
 ids=lambda s:list(map(int,s))
 assert ids(v)==r['visual_ids']
 assert ids(a.translate(str.maketrans('456','002')))==r['audio_ids']
 assert r['visual_ms']==[500,1500,2500] and r['frames']==90
 errors.extend(abs(b-c) for b,c in zip(r['audio_ms'],[500,1500+t,2500]))
 if v!='123' or a not in ['123','163']:
  assert r['ordered']=='invalid-ID'
  wrong.append(r)
 else:
  assert r['ordered']=={0:'within',40:'within',50:'inconclusive-boundary',80:'outside',-80:'outside'}[t]
assert max(errors)<=2
def passed(rows):return [sum(r[key]=='within' for r in rows) for key in ['marker_result','pair_only','ordered']]
assert len(wrong)==8 and passed(wrong)==[8,2,0]
assert hashlib.sha256(Path('baseline.py').read_bytes()).hexdigest()=='a3d66047e96abca2535a7609a75bc1e12938342554f9ad58b7af73b6cde90c5d'
try:detect(Path('first-control.mp4'))
except ValueError as x:assert str(x)=='video format'
else:raise AssertionError('malformed rate accepted')
spliced=data('spliced.json')
assert [r['file'] for r in spliced]==['123.mp4','113.mp4','321.mp4']
for r in spliced:
 assert r['visual_ids']==r['audio_ids']==ids(Path(r['file']).stem)
 assert r['offsets_ms']==[0,0,0]
assert passed(spliced[:1])==[1,1,1] and passed(spliced[1:])==[2,2,0]
print('Source fixtures: 14. Wrong or ambiguous IDs: 8. Accepted by ordinal, agreement, expected sequence:',passed(wrong))
print('Maximum onset error in 1 ms bins:',max(errors))
print('Splices: 3. Wrong order: 2. Accepted:',passed(spliced[1:]))
