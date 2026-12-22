// Parts are consecutive byte slices of ONE Go string. Range reports byte indices.
export function* goRange(parts) {
  const pending=new Uint8Array(4);
  let index=0,n=0,width=0,cp=0;
  for(const part of parts)for(const b of part){
    if(n){
      const lead=pending[0];
      if(b>=128 && b<=191 && (n!==1 || !(
        (lead===224 && b<160)||(lead===237 && b>=160)||
        (lead===240 && b<144)||(lead===244 && b>=144)))){
        pending[n++]=b; cp=cp*64+(b&63);
        if(n===width){yield [index,cp];index+=n;n=0}
        continue;
      }
      // Invalid prefix. Its continuation bytes are also invalid as leading bytes.
      for(let i=0;i<n;i++)yield [index++,65533];
      n=0;
    }
    if(b<128){yield [index++,b];continue}
    if(b<194||b>244){yield [index++,65533];continue}
    width=b<224?2:b<240?3:4;
    cp=b&(127>>width);pending[0]=b;n=1;
  }
  for(let i=0;i<n;i++)yield [index++,65533];
}
// Use a distinct decoder per field. Do not apply this policy to whole documents.
export function textField(parts){
  const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
  let s='';
  for(const part of parts)s+=decoder.decode(part,{stream:true});
  return s+decoder.decode();
}
