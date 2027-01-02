from pathlib import Path
base=Path(__file__).parent
for name,src in {
 'sync_helper':'func helper(v View){v.Draw()}\n//goscript:sync\nfunc render(v View){helper(v)}',
 'blocking_helper':'func helper(v View){ <-ready;v.Draw()}\n//goscript:sync\nfunc render(v View){helper(v)}',
 'escape':'var saved func()\n//goscript:sync\nfunc render(v View){saved=v.Draw}',
 'dynamic':'var invoke func(View)\n//goscript:sync\nfunc render(v View){invoke(v)}',
}.items():
 d=base/name
 d.mkdir(exist_ok=True)
 (d/'go.mod').write_text('module example.org/lab/'+name+'\n\ngo 1.22\n')
 (d/'main.go').write_text('package main\ntype View struct{}\nfunc (View) Draw(){println("draw")}\nvar ready=make(chan struct{},1)\n'+src+'\nfunc main(){\n'+('ready<-struct{}{}\n' if name=='blocking_helper' else 'invoke=func(v View){v.Draw()}\n' if name=='dynamic' else '')+'render(View{})\n'+('saved()\n' if name=='escape' else '')+'}\n')
