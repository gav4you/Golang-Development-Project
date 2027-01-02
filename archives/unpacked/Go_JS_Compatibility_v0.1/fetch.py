"""Fetch only the two projects' locked reference modules and the shared fixture."""
import concurrent.futures,hashlib,json,pathlib,subprocess
def get(row):
    p=pathlib.Path(row['dest'])
    if p.is_absolute() or '..' in p.parts or p.parts[0] not in ('refgo','refts'):raise ValueError(p)
    p.parent.mkdir(exist_ok=True)
    data=p.read_bytes() if p.exists() else subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','60',row['url']])
    if hashlib.sha256(data).hexdigest()!=row['sha256']: raise RuntimeError("Unexpected source, inspect before updating: "+str(p))
    if not p.exists():p.write_bytes(data)
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(get,json.loads(pathlib.Path('sources.json').read_text())))
