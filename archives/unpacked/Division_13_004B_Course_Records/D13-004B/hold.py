from export import *
root=P(sys.argv[1])/'10000/public';p=P(sys.argv[1])/'edit'
p.mkdir();js=next(root.glob('course-*.js')).name
page,cue=make(10000,2,js)
assert (root/('cues-'+sha(cue)+'.bin')).read_bytes()==cue
assert page!=(root/'course/10000/index.html').read_bytes()
for key,b in [('course/10000/index.html',page),('heads/10000.txt',header(10000,2,1797757210,page))]:
 f=p/key;f.parent.mkdir(exist_ok=True,parents=True);f.write_bytes(b)
