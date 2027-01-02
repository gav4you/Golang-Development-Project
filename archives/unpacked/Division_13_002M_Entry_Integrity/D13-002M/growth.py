from emit import *
from prev.mirror import emit
import os,tempfile
from html.parser import HTMLParser
class Tags(HTMLParser):
 def handle_starttag(self,tag,attrs):
  if tag=='script':self.scripts.append(dict(attrs))
  if tag=='link':assert dict(attrs)['rel']=='icon'
def audit(doc):
 t=Tags();t.scripts=[];t.feed(doc.decode());t.close()
 assert t.scripts==[dict(type='module',src='../../'+script,integrity='sha256-'+base64.b64encode(bytes.fromhex(pin)).decode())]
 assert message.encode() in doc
out=[]
with tempfile.TemporaryDirectory() as t:
 for n in [1,100,10000]:
  root=P(t)/str(n)
  os.chdir('prev')
  try:emit(root,'page',n)
  finally:os.chdir('..')
  public=root/'page/public';code=(public/script).read_bytes()
  selected=None
  for i in range(1,n+1):
   doc=(public/f'course/{i}/index.html').read_bytes()
   h=doc.split(b'data-cues="')[1][:64].decode()
   cue=(public/f'cues-{h}.bin').read_bytes()
   assert digest(cue)==h and cue[:8]==i.to_bytes(4,'big')+bytes([0,0,0,1])
   bound=bind(doc,code,i,1,h)
   audit(bound)
   if i==1:
    selected=[digest(bound),digest(code),h]
    assert bound==P('preview/public/course/1/index.html').read_bytes()
    for b in [doc+b' ',doc.replace(b'<script',b'<script type=module src="../../'+script.encode()+b'"></script><script'),b'<link rel="modulepreload" href="../../'+script.encode()+b'">'+doc,doc.replace(b'../../',b'../'),doc.replace(b'type=module',b'type=module integrity="sha256-bad"')]:
     try:bind(b,code,i,1,h)
     except ValueError:continue
     raise AssertionError('accepted document')
    for f in ['slice','original','graph']:
     try:bind(doc,P('prev/plan/'+f+'.js').read_bytes(),i,1,h)
     except ValueError:continue
     raise AssertionError('accepted code')
  out.append(dict(count=n,pagesChecked=n,rejected=8,selected=selected))
assert all(r['selected']==out[0]['selected'] for r in out)
print(json.dumps(out,indent=2))
