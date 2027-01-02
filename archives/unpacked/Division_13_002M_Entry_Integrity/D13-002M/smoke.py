import probe,gzip,threading,urllib.request as u
if not __debug__:raise RuntimeError('enable checks')
with probe.ThreadingHTTPServer(('127.0.0.1',0),probe.Handler) as s:
 t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 try:
  for m in ('clean','name','checked','preload','matched','stale'):
   for base in ('/','/repo/'):
    probe.files=probe.fixtures(m,base)
    assert len(probe.files)==6
    for path,(mime,data) in probe.files.items():
     with u.urlopen('http://127.0.0.1:'+str(s.server_port)+path,timeout=4) as r:
      assert r.status==200 and r.headers['Content-Type']==mime and gzip.decompress(r.read())==data
    print(m,base,'6 HTTP fixtures, no browser')
 finally:s.shutdown();t.join()
