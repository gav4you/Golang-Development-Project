import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash = key=>createHash('sha256').update(String(key)).digest('hex')
const courses=Array.from({length:100},(_,c)=>Array.from({length:100},(_,i)=>({id:hash(c*100+i).slice(0,16),title:'Lesson '+(i+1)+' in course '+(c+1),duration:300+parseInt(hash(i+':'+c).slice(0,6),16)%4800,poster:'/img/'+hash('poster'+(100*c+i)).slice(0,16)+'.webp'})))
const js=x=>'export default '+JSON.stringify(x)+';'
const bytes=x=>gzipSync(x,{level:6}).length
const complete=js(courses)
const parts=courses.map(js)
const all=bytes(complete),one=bytes(parts[0]),pre=parts.reduce((a,x)=>a+bytes(x),0)
assert.deepEqual((await import("data:text/javascript;base64,"+Buffer.from(complete).toString('base64'))).default[0],(await import("data:text/javascript;base64,"+Buffer.from(parts[0]).toString('base64'))).default)
console.log({catalog_raw:complete.length,one_raw:parts[0].length,all,one,pre,total_lessons:courses.flat().length,percent_saved:(1-one/all)*100,firstCourseMatches:true})
export {complete,parts,courses}
