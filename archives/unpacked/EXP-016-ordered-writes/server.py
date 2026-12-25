"""Synthetic, loopback-only fixture. Start only via run.mjs in a scratch directory."""
import secrets
import http.server as http,json,os,re,sqlite3,sys
from contextlib import closing
db,mode,cut,action=sys.argv[1:]
assert mode in ('split','atomic','head','bodyOnly','guard')
def conn():
 c=sqlite3.connect(db,timeout=3,isolation_level=None)
 c.execute('PRAGMA synchronous=FULL')
 return c
with closing(conn()) as c:
 assert c.execute('pragma journal_mode=DELETE').fetchone()[0]=='delete'
 c.executescript("""
 CREATE TABLE IF NOT EXISTS scene(total INTEGER, effects INTEGER);
 INSERT INTO scene SELECT 0,0 WHERE NOT EXISTS(SELECT 1 FROM scene);
 CREATE TABLE IF NOT EXISTS streams(name TEXT PRIMARY KEY, active INTEGER);
 INSERT OR IGNORE INTO streams VALUES ('A',1),('B',1),('big',1);
 CREATE TABLE IF NOT EXISTS receipts(stream TEXT, slot TEXT, seq TEXT, identity TEXT, result TEXT, PRIMARY KEY(stream,slot));
 """)
 if action=='purge' and mode in ('atomic','split'): c.execute('delete from receipts')
 if action=='retire': c.execute("UPDATE streams SET active=0 WHERE name='A'")
 if action=='seed': c.execute("insert into receipts values('big','head','9007199254740991','seed','{}')")
def crash(stage):
 if stage==cut: os._exit(71)
def edit(c,x):
 if not isinstance(x,dict) or set(x)-({'prev'} if mode=='guard' else set())!={'stream','seq','intent','add'}:return 400,{}
 s,q,i,v=(x[k] for k in ('stream','seq','intent','add'))
 if not all(isinstance(z,str) for z in (s,q,i)) or not re.fullmatch('[1-9][0-9]{0,18}',q) or not re.fullmatch('[a-z0-9-]{1,48}',i) or type(v)!=int or not 1<=v<=100:return 400,{}
 # Single simulated fixture principal, scene and endpoint. Admission precedes any cached result.
 c.execute('BEGIN IMMEDIATE')
 if not c.execute('select 1 from streams where name=? and active=1',(s,)).fetchone():return 403,{}
 head=mode in ('head','bodyOnly','guard')
 slot='head' if head else q
 prev=x.get('prev')
 if prev is not None and (not isinstance(prev,str) or not re.fullmatch('[0-9a-f]{32}',prev)):return 400,{}
 identity=json.dumps([v] if mode=='bodyOnly' else [i,v,prev])
 row=c.execute('select seq,identity,result from receipts where stream=? and slot=?',(s,slot)).fetchone()
 if row and row[0]==q:
  if identity!=row[1]:return 409,{}
  return 200,json.loads(row[2])
 last=int(row[0]) if row else 0
 if head:
  if int(q)<=last:return 410,{}
  if int(q)!=last+1:return 409,{}
 if mode=='guard':
  old=json.loads(row[2]) if row else {}
  if prev!=old.get('next'):return 412,{}
  if i==old.get('intent'):return 409,{}
 crash('before')
 c.execute('update scene set total=total+?,effects=effects+1',(v,))
 result=dict(zip(('total','revision'),c.execute('select total,effects from scene').fetchone()))
 result.update(stream=s,seq=q,intent=i)
 if mode=='guard': result['next']=secrets.token_hex(16)
 if mode=='split':
  c.commit()
  c.execute('BEGIN IMMEDIATE')
 crash('mutated')
 c.execute('insert or replace into receipts values(?,?,?,?,?)',(s,slot,q,identity,json.dumps(result)))
 crash('recorded')
 c.commit()
 crash('committed')
 return 200,result
class Handler(http.BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def respond(self,status,value):
  data=json.dumps(value).encode()
  self.send_response(status);self.send_header('Content-Type','application/json')
  self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_POST(self):
  if self.path!='/edit' or not 0<int(self.headers.get('Content-Length','0'))<=512:return self.respond(400,{})
  x=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  with closing(conn()) as c: result=edit(c,x)
  self.respond(*result)
 def do_GET(self):
  if self.path!='/state':return self.respond(404,{})
  with closing(conn()) as c:
   value=c.execute('select total,effects,(select count(*) from receipts) from scene').fetchone()
  self.respond(200,dict(zip(('total','effects','receipts'),value)))
class Local(http.ThreadingHTTPServer):
 request_queue_size=48
with Local(('127.0.0.1',0),Handler) as server:
 print(json.dumps(dict(port=server.server_port,sqlite=sqlite3.sqlite_version,python=sys.version.split()[0])),flush=True)
 server.serve_forever()
