from engines import *
# Follow-up after both repairs tied on the inner field.
patterns={'he':('בקשה ',' נכשלה'),'ar':('الطلب ',' فشل'),'en':('Request ',' failed')}
rows=[]
for lang,(left,right) in patterns.items():
 for before,after in [('400 - ',''),('',' - 400'),('400 / ',' / 512'),('',' 400'),('400 ','')]:
  rtl=int(lang!='en')
  id='123-abc'
  for arm,v in [('neutral','\ufffc'),('plain',id),('marks','\u200e'+id+'\u200e'),('isolate','\u2066'+id+'\u2069')]:
   start=len(left+before);s=left+before+v+after+right
   def outer(order):
    seq=['#' if start<=i<start+len(v) else s[i] for i in order if s[i] not in '\u200e\u2066\u2069' and len(left)<=i<len(s)-len(right)]
    import re
    return re.sub('#+','#',''.join(seq))
   q=outer(visual(s,rtl));xy,_=positions(s,rtl,0);p=outer(sorted(range(len(s)),key=xy.__getitem__))
   if arm=='neutral': oracle=q
   rows.append(dict(lang=lang,before=before,after=after,arm=arm,icu=q,pango=p,reference=oracle))
print(json.dumps(rows,indent=1))
