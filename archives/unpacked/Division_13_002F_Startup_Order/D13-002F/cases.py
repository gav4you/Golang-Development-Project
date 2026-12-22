from pathlib import Path
import shutil,sys
cases=['order','empty','retained','hyphen','dot','suffix','empty-fixed','hyphen-fixed','dot-fixed','order-fixed']
def make(root):
 root.mkdir()
 for case in cases:
  d=root/case
  shutil.copytree('src',d)
  fixed=case.endswith('-fixed')
  kind=case.split('-')[0]
  if kind in ('empty','retained'):
   (d/'zz').mkdir()
   (d/'zz/empty.go').write_text('package zz\n'+('import _ "example.org/div13/registry"\n' if kind=='retained' else ''))
   (d/'middle/barrier.go').write_text('package middle\n\nimport _ "example.org/div13/zz"\n')
  z={'hyphen':'middle-x','dot':'middle.x','suffix':'middlex'}.get(kind,'zeta')
  if z!='zeta':
   (d/'zeta').rename(d/z)
   f=d/'alpha/a.go';f.write_text(f.read_text().replace('/zeta','/'+z))
  if fixed:
   # Explicit source decision for these synthetic fixtures only.
   winner,other=('middle',z) if kind=='empty' else (z,'middle')
   pkg='middle' if winner=='middle' else 'zeta'
   if kind=='order':
    (d/'middle/zz_order.go').write_text('package middle\nimport _ "example.org/div13/registry"\n')
   (d/winner/'zz_order.go').write_text(f'package {pkg}\nimport _ "example.org/div13/{other}"\n')
if __name__=='__main__':make(Path(sys.argv[1]))
