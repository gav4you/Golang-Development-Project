import {readFileSync as read} from 'node:fs'
import {gzipSync,brotliCompressSync,constants} from 'node:zlib'
import {createHash} from 'node:crypto'
const rows=[]
for(const c of ['order','override']){
 for(const [codec,fn] of [['raw',b=>b],...[1,6,9].map(level=>['gzip'+level,b=>gzipSync(b,{level})]),...[4,9,11].map(q=>['br'+q,b=>brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:q}})])]){
 const row={c,codec}
 for(const mode of ['bundle','split']){
  const dir='sites/'+c+'/'+mode+'/'
  const files=JSON.parse(read(dir+'report.json')).files
  let opening=0,play=0
  for(const [name,r] of Object.entries(files)){
   const b=read(dir+'public/'+name)
   if(createHash('sha256').update(b).digest('hex')!==r.sha256)throw Error('hash')
   const n=fn(b).length
   if(name.startsWith('action-'))play+=n;else opening+=n
  }
  row[mode]={opening,play,total:opening+play}
 }
 row.saved=row.bundle.opening-row.split.opening
 row.extraThroughPlay=row.split.total-row.bundle.total
 rows.push(row)
 }
}
console.log(JSON.stringify({node:process.version,brotli:process.versions.brotli,zlib:process.versions.zlib,rows},null,2))
