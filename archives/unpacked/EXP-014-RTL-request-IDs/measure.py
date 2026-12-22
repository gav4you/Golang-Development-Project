from engines import *
fields=json.load(open(sys.argv[1]))['fields']
templates={'en':('Request ',' failed'),'he':('בקשה ',' נכשלה'),'ar':('الطلب ',' فشل')}
rows=[];summary={}
for lang,(left,right) in templates.items():
 rtl=int(lang!='en')
 for arm in ('plain','marks','isolate'):
  groups=collections.defaultdict(list);count=collections.Counter()
  for field in fields:
   id=field['id'];v={'plain':id,'marks':'\u200e'+id+'\u200e','isolate':field['plainText']}[arm]
   s=left+v+right;start=len(left)+v.index(id);assert s[start:start+len(id)]==id
   ic=assess(visual(s,rtl),start,id);row=dict(lang=lang,arm=arm,id=id,icu=ic)
   for w in (0,160,320):
    xy,width=positions(s,rtl,w);cs=xy[start:start+len(id)]
    assert len(set(cs))==len(id)
    actual=assess(sorted(range(len(s)),key=xy.__getitem__),start,id)
    row[str(w)]=[actual,width,len(set(y for y,x in cs))]
    if not w:
     groups[actual].append(id)
     count['pangoChanged']+=actual!=id;count['icuChanged']+=ic!=id;count['disagree']+=actual!=ic
    else:
     count['changed'+str(w)]+=actual!=id;count['overflow'+str(w)]+=width>w
   rows.append(row)
  summary[lang+'-'+arm]=dict(count,collisionGroups={k:v for k,v in groups.items() if len(v)>1})
print(json.dumps(dict(icu=list(version),pango=P.version_string(),font=font,n=len(fields),summary=summary,observations=rows),indent=1))
