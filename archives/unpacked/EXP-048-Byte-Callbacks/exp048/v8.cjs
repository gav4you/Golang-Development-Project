const fs=require('fs'),vm=require('vm'),d=process.argv[2]
const src=f=>fs.readFileSync(d+'/'+f+'.js','utf8')
const other=vm.runInNewContext(src('source')+'\ncreateInput',{}, {timeout:5000})
const ctx=vm.createContext({other})
for(const f of ['source','runtime'])vm.runInContext(src(f),ctx,{timeout:5000})
const res=vm.runInContext(fs.readFileSync('matrix.js','utf8'),ctx,{timeout:9000})
fs.writeFileSync(d+'/v8.json',JSON.stringify(JSON.parse(res),null,1)+'\n')
console.log(process.version,process.versions.v8)
