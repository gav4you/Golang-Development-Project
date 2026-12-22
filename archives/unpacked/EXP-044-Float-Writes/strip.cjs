// Whitespace only. No renaming, no optimization. Explicit semicolons in this one input.
const fs=require('node:fs'),source=fs.readFileSync('bridge.js','utf8');
const mod={exports:{}};
new Function('exports','module',process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'])(mod.exports,mod);
const t=mod.exports.tokenizer(source,{ecmaVersion:'latest'});
let x='',prev='';
for(const item of t){
 const s=source.slice(item.start,item.end);
 if(/[$\w]$/.test(prev)&&/^[$\w]/.test(s))x+=' ';
 x+=s;prev=s;
}
new Function(x);fs.writeFileSync(process.argv[2],x+'\n');console.log(mod.exports.version);
