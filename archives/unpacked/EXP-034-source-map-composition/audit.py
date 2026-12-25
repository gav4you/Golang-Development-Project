"""Offline debug artifact selector. The release key comes from a trusted build record."""
import hashlib,json,sys,itertools,collections
from pathlib import Path
def digest(b):return hashlib.sha256(b).hexdigest()
def manifest_id(m):
 return digest(json.dumps(m,separators=(',',':'),ensure_ascii=False).encode())
def select(key,record,js,mapbytes,sources):
 # Return the *same bytes* for lookup, or no source attribution.
 if key is None or manifest_id(record)!=key or record.get('schema')!=1:return None
 if digest(js)!=record['script'] or digest(mapbytes)!=record['map']:return None
 if sorted(sources)!=sorted(n for n,h in record['sources']):return None
 if any(digest(sources[n])!=h for n,h in record['sources']):return None
 return (mapbytes,sources)
def audit(base):
 ids=[l+'-'+v for l in ('sync','async') for v in 'ABC']
 dirs={i:base/i for i in ids}
 records={i:json.loads((p/'manifest.json').read_bytes()) for i,p in dirs.items()}
 scripts={i:(p/'app.mjs').read_bytes() for i,p in dirs.items()}
 maps={i:(p/'app.mjs.map').read_bytes() for i,p in dirs.items()}
 sources={i:{x.name:x.read_bytes() for x in sorted(p.glob('*.go'))} for i,p in dirs.items()}
 counts=collections.Counter()
 for target,j,m,g in itertools.product(ids,repeat=4):
  # Oracle uses direct file equality and does not consume the manifest hashes.
  want=scripts[target]==scripts[j] and maps[target]==maps[m] and sources[target]==sources[g]
  record=records[target]
  got=select(record['key'],record['manifest'],scripts[j],maps[m],sources[g]) is not None
  counts['combinations']+=1;counts['correct_content']+=want
  counts['wrong_accepted_script_only']+=not want and scripts[target]==scripts[j]
  counts['wrong_accepted_script_map']+=not want and scripts[target]==scripts[j] and maps[target]==maps[m]
  counts['wrong_accepted_tuple']+=not want and got
  counts['correct_rejected_tuple']+=want and not got
  assert want==got
 for i in ids:
  r=records[i]
  assert select(None,r['manifest'],scripts[i],maps[i],sources[i]) is None
  for j in ids:
   if i!=j:
    assert select(r['key'],records[j]['manifest'],scripts[j],maps[j],sources[j]) is None
    counts['swapped_records_rejected']+=1
 for a in json.loads((base/'composition.json').read_bytes()):
  rows=json.loads((base/a['id']/(a['mode']+'-frames.json')).read_bytes())
  assert len(rows)==224
  assert a['wrong']==0 and a['helper']==a['lookup']==(111 if a['mode']=='drop' else 0)
  assert a['tokenOffset']==(112 if a['mode']=='fence' else 0)
  for row in rows:
   n,line,col=row['want']
   if n.endswith('.go'):
    text=sources[a['id']][n].decode().splitlines()[line-1]
    assert col==len(text[:text.index('fmt.Print')].encode('utf-16-le'))//2+1
    if a['mode']=='fence':assert row['errorToken']==[n,line,col+4]
    else:assert row['errorToken']==row['want']
    assert row['got']==row['entry']==row['want']
   elif a['mode']!='drop':
    assert row['got']==row['entry']==row['want'] and row['errorToken']==None
 print(json.dumps(counts,indent=2,sort_keys=True))
if __name__=='__main__':audit(Path(sys.argv[1]))
