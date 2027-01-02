opening='base|shared|setM|setP|setZ'
def replace(s,old,new):
 assert s.count(old)==1,(old,s.count(old))
 return s.replace(old,new)
def mutate(d,n):
 if n=='js':
  (d/'zeta/zzz_browser.go').write_text('//go:build js && ecmascript\n\npackage zeta\n\nimport "example.org/div13/registry"\n\nfunc init() { registry.InstallP() }\n')
 elif n:
  r=d/'registry/r.go'
  trigger=opening+'|play|Z'*(n-1)
  r.write_text(replace(r.read_text(),'state += "|play"',f'if state == "{trigger}" {{ state += "|renew" }}; state += "|play"'))
