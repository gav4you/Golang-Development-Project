(function probe(load){
 const a=load(0), b=load(1)
 const same=a===b,child=a.humanize===b.humanize
 a.enable('course:a')
 const afterA=[a.enabled('course:a'),b.enabled('course:a')]
 b.enable('course:b')
 const afterB=[a.enabled('course:a'),b.enabled('course:b')]
 return {same,child,afterA,afterB,repeated:a===load(0)&&b===load(1),duration:a.humanize(2000)}
})