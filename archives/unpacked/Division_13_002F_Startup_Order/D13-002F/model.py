from pathlib import Path
from graph import schedule,contract,visit
from itertools import permutations
import hashlib,heapq,json,collections,re,sys
from cases import cases
# No broad claim for reserved, non-ASCII or remapped package paths.
def symbol(v):return v.replace('.','%2e')+'..inittask'
def project(g,active,by_name=symbol):
 # Keep an init task when it has its own startup code OR it depends on another task.
 keep=set(active)
 while True:
  new=keep|{n for n in g if g[n]&keep}
  if new==keep:break
  keep=new
 deps={n:g[n]&keep for n in keep}
 q=[(by_name(n),n) for n in keep if not deps[n]]
 heapq.heapify(q)
 out=[]
 while q:
  _,n=heapq.heappop(q);out.append(n)
  for x in keep:
   if n in deps[x]:
    deps[x].remove(n)
    if not deps[x]:heapq.heappush(q,(by_name(x),x))
 assert len(out)==len(keep)
 return [n for n in out if n in active],out
def record(d):
 g={};acts={};todo=['course']
 while todo:
  n=todo.pop()
  if n in g:continue
  s='\n'.join(p.read_text() for p in sorted((d/n).glob('*.go')))
  assert s
  g[n]=set(re.findall(r'"example.org/div13/([^"]+)"',s));todo.extend(g[n])
  if 'func init()' in s:
   acts[n]='shared' if n=='registry' else re.search(r'Install([MZ])\(',s)[1]
 order=schedule(g);expected=[n for n in order if n in acts]
 pred,tasks=project(g,acts)
 raw,_=project(g,acts,lambda n:n)
 collapse=schedule(contract(g,set(acts)))
 return dict(edges={v:sorted(g[v]) for v in sorted(g)},paths=order,tasks=[symbol(n) for n in tasks],
    dfsWinner=acts[[x for x in visit(g) if x in acts][-1]],omitted=sorted(set(g)-set(tasks)),expected=expected,specWinner=acts[expected[-1]],taskWinner=acts[pred[-1]],
    beforeSymbolEncoding=raw,taskEffects=pred,naiveCollapse=collapse,block=expected!=pred)
def sweep(names):
 pairs=list(permutations(names,2));count=collections.Counter();digest=hashlib.sha256()
 for code in range(4096):
  g={x:set() for x in names}
  for i,(x,y) in enumerate(pairs):
   if code>>i&1:g[x].add(y)
  try:full=schedule(g)
  except ValueError:continue
  count['graphs']+=1
  for mask in range(16):
   a={x for i,x in enumerate(names) if mask>>i&1}
   ref=[x for x in full if x in a]
   pred,scheduled=project(g,a)
   # Independent retained-set construction and exhaustive tie-break check.
   live=[]
   for x in full:
    if x in a or g[x].intersection(live):live.append(x)
   perm=next(p for p in permutations(sorted(live,key=symbol)) if all(g[v].intersection(live)<=set(p[:i]) for i,v in enumerate(p)))
   assert list(perm)==scheduled
   naive=schedule(contract(g,a))
   fixed={x:set(y) for x,y in g.items()}
   for x,y in zip(ref,ref[1:]):fixed[y].add(x)
   assert schedule(fixed)==full
   after,_=project(fixed,a)
   dfs=[x for x in visit(g) if x in a]
   count['traversal_conflict_only']+=dfs!=ref and pred==ref
   count['task_conflict_only']+=dfs==ref and pred!=ref
   count['both_conflict']+=dfs!=ref and pred!=ref
   count['identical_wrong_orders']+=dfs==pred and pred!=ref
   assert [x for x in visit(fixed) if x in a]==ref
   count['cases']+=1
   count['wrong_order']+=pred!=ref
   count['wrong_last']+=pred[-1:]!=ref[-1:]
   count['naive_disagrees_with_task_model']+=naive!=pred
   count['after_explicit_precedence']+=after!=ref
   digest.update(json.dumps([code,mask,ref,pred,naive,after]).encode())
 assert count['graphs']==543 and count['cases']==8688 and count['after_explicit_precedence']==0
 return dict(names=names,counts=count,sha256=digest.hexdigest())
if __name__=='__main__':
 rows={k:record(Path(sys.argv[1])/k) for k in cases}
 assert {k for k,v in rows.items() if v['block']}=={'empty','hyphen','dot'}
 assert rows['empty']['specWinner']==rows['retained']['specWinner']=='M'
 assert rows['retained']['taskWinner']=='M' and rows['empty']['taskWinner']=='Z'
 assert rows['retained']['naiveCollapse']!=rows['retained']['taskEffects']
 print(json.dumps(dict(fixtures=rows,sweeps=[sweep(list('abcd')),sweep(['a','a-x','b','c']),sweep(['a','a.x','b','c'])]),indent=2,sort_keys=True))
