"""Exhaust all 4-label DAGs, including non-connected ones below an implicit importing root."""
import itertools as it,json,hashlib,sys,collections
from pathlib import Path
def schedule(g):
    order=[]
    while len(order)<len(g):
        ready=[v for v in g if v not in order and g[v]<=set(order)]
        if not ready: raise ValueError('cycle')
        order.append(min(ready))
    return order
def visit(g):
    order=[]
    def f(p):
        if p in order:return
        for v in sorted(g[p]): f(v)
        order.append(p)
    for v in sorted(g): f(v)
    return order
def contract(g,effects):
    # Retain every dependency between surviving nodes, even through empty nodes.
    def reach(v):
        s=set(g[v])
        for w in g[v]:s.update(reach(w))
        return s
    return {v:reach(v)&effects for v in effects}
def examine():
    labels='abcd'
    pairs=list(it.permutations(labels,2))
    counts=collections.Counter()
    digest=hashlib.sha256()
    examples={}
    for code in range(1<<len(pairs)):
        g={v:set() for v in labels}
        for bit,(v,w) in enumerate(pairs):
            if code>>bit&1:g[v].add(w)
        try:order=schedule(g)
        except ValueError:continue
        # Independent oracle: choose lexicographically first valid permutation.
        assert order==list(next(p for p in it.permutations(labels) if all(g[v]<=set(p[:i]) for i,v in enumerate(p))))
        counts['DAGs']+=1
        for mask in range(16):
            live={v for i,v in enumerate(labels) if mask>>i&1}
            ref=[v for v in order if v in live]
            collapsed=contract(g,live)
            fixed={v:set(deps) for v,deps in collapsed.items()}
            for prev,nxt in zip(ref,ref[1:]):fixed[nxt].add(prev)
            # Same scheduling against a full graph with order constraints.
            full={v:set(deps) for v,deps in g.items()}
            for prev,nxt in zip(ref,ref[1:]):full[nxt].add(prev)
            assert schedule(full)==order
            tests={'dfs':[v for v in visit(g) if v in live],'prune_first':schedule(collapsed),'chain':visit(fixed)}
            counts['cases']+=1
            if len(live)>=2:counts['at_least_two']+=1
            for key,obs in tests.items():
                counts[key+'_wrong_order']+=obs!=ref
                counts[key+'_wrong_winner']+=obs[-1:]!=ref[-1:]
                if obs!=ref:
                    ex=dict(graph={v:sorted(g[v]) for v in labels},active=sorted(live),full=order,expect=ref,actual=obs)
                    if key not in examples or (code.bit_count(),len(live))<tuple(examples[key][0]):examples[key]=[[code.bit_count(),len(live)],ex]
            assert tests['chain']==ref
            digest.update(json.dumps([code,mask,ref,tests],sort_keys=True).encode()+b'\n')
    assert counts['DAGs']==543 and counts['cases']==8688
    assert counts['prune_first_wrong_winner']>0 and counts['dfs_wrong_winner']>0
    print(json.dumps(dict(counts=counts,examples=examples,rows_sha256=digest.hexdigest()),sort_keys=True,indent=2))
if __name__=='__main__':examine()
