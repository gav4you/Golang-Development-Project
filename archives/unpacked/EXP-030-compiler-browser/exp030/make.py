import csv
from pathlib import Path
rows=list(csv.DictReader(open('vectors.csv')))
assert len(rows)==len(set(r['x'] for r in rows))==22340
s=''.join(('-' if int(r['x'])<0 else '+')+format(abs(int(r['x'])),'016x')+format(int(r['direct']),'08x')+format(int(r['via64']),'08x') for r in rows)
Path('extra/sweep/data.go').write_text('package main\nconst data = "'+s+'"\n')
