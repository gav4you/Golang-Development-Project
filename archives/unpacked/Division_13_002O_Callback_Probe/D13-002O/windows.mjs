// Coordinates are zero-based UTF-16. This fixture accepts LF input only.
export const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]
export const xy=p=>[p.lineNumber,p.columnNumber]
export function choose(lo,hi,points){
 const permitted=points.filter(p=>p.type!=='return'&&cmp(xy(p),lo)>=0&&cmp(xy(p),hi)<0)
 return permitted.length===1?xy(permitted[0]):null
}
// This enumeration assumes ordered, unique locations within a stable script.
// Never infer completion from a short nonempty page. Stop on an empty suffix.
export async function enumerate(read,lengths){
 const end=[lengths.length-1,lengths.at(-1)]
 let cursor=[0,0]
 const pages=[],points=[]
 while(cmp(cursor,end)<0){
  const batch=await read(cursor,end)
  pages.push([cursor,batch.length])
  if(!batch.length)break
  for(const item of batch){
   const p=xy(item)
   if(cmp(p,cursor)<0||cmp(p,end)>=0||p[1]>lengths[p[0]])throw Error('unstable or unordered result')
   points.push(item)
   cursor=p[1]===lengths[p[0]]?[p[0]+1,0]:[p[0],p[1]+1]
  }
 }
 return {pages,points}
}
