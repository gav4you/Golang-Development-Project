import json,sys,pathlib
d=pathlib.Path(sys.argv[1])
rows=json.loads((d/'summary.json').read_text())['rows']
assert len(rows)==44 and len(set(r['label'] for r in rows))==44
assert all(all(r['checks'].values()) for r in rows)
print('fixture / build | native matches out of 2 | opening gzip | tap 1 gzip | tap 1 ms root, repo | tap 2 ms root, repo')
for key in sorted(set(r['label'].rsplit('-',1)[0] for r in rows)):
 a,b=[next(r for r in rows if r['label']==key+'-'+suffix) for suffix in ['root','repo']]
 assert a['body']==b['body']
 print(key,sum(x['parity'] for x in [a,b]),a['body']['open'],a['body']['tap1'],*['/'.join(str(round(x['tapMs'][i],1)) if x['tapMs'] else '-' for x in [a,b]) for i in [0,1]],sep=' | ')
logs=[json.loads((d/(r['label']+'.json')).read_text()) for r in rows]
print('min idle',min(l['idleSeconds'] for l in logs),'requests',sum(len(l['network']) for l in logs),'idle requests',sum(sum(r['phase']=='idle' for r in l['network']) for l in logs))
