(function(a,b,c){
 const describe=x=>[x.ms(2000),x.ms('1w')??null,x.ms(-2000)]
 return {pluginShared:a===b,childShared:a.ms===b.ms,values:[a,b,c].map(describe)}
})
