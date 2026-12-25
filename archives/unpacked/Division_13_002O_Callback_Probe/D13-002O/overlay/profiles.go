// Reviewed GoESM outputs only. Run from this kit's root after build.sh checks.
package main

import (
 "crypto/sha256"
 _ "embed"
 "encoding/base64"
 "encoding/json"
 "fmt"
 "os"
 "regexp"
 "path/filepath"
 "strings"
)

//go:embed shared.js
var shared string
//go:embed archive/order/div13.js
var a string
//go:embed archive/override/div13.js
var b string

const pin="3e90d12b2f0348d413cf814e3879e46821b93fcbfeff5bdeb99faa23ecd33852"
const pkg="// example.org/div13/"
func must(e error){if e!=nil{panic(e)}}
func check(ok bool){if !ok{panic("outside reviewed startup profiles")}}
func hash(s string)string{return fmt.Sprintf("%x",sha256.Sum256([]byte(s)))}
func read(p string)string{data,e:=os.ReadFile(p);must(e);return string(data)}
func between(s,x,y string)string{
 check(strings.Count(s,x)==1 && strings.Count(s,y)==1)
 i,j:=strings.Index(s,x),strings.Index(s,y)
 check(i<j);return s[i:j]
}
func split(s string)(string,string,string){
 r:=between(s,pkg+"registry.ts",pkg+"course.ts")
 check(strings.Count(r,"function Start() {")==1)
 i:=strings.Index(r,"function Start() {")
 j:=strings.Index(r[i:],"\n}\n");check(j>=0);j+=i+3
 return strings.Replace(s,r,"",1),r[:i]+r[j:],r[i:j]
}
func emitShared(r string)string{
 i:=strings.Index(r,pkg+"middle.ts");check(i>=0)
 head:=r[:i]
 return strings.Replace(head,between(head,"function InstallM()","function $init1()"),"",1)+shared
}
func tag(s string)string{
 h:=sha256.Sum256([]byte(s))
 return fmt.Sprintf(`<script type=module integrity="sha256-%s" src="../../course-%s.js"></script>`,base64.StdEncoding.EncodeToString(h[:]),hash(s))
}
type row struct {
 Path string `json:"path"`
 SHA string `json:"sha256"`
 Bytes int `json:"bytes"`
 Why string `json:"why"`
}
func sequence(reg string, target string) string{
 var seq,trace string
 trace="Course 1 base|shared"
 for _,m:=range regexp.MustCompile(`(?m)^  Install([MPZ])\(\);$`).FindAllStringSubmatch(reg,-1){
  seq+=m[1];trace+="|set"+m[1]
 }
 check(strings.HasPrefix(read(filepath.Join("archive",target,"native.txt")),trace+"\n"))
 return seq
}
func main(){
 check(len(os.Args)==5)
 root,out,mode:=os.Args[1],os.Args[2],os.Args[3]
 check(mode=="exact" || mode=="shared")
 profiles:=strings.Split(strings.TrimSuffix(read(os.Args[4]),"\n"),"\n")
 used:=map[string]bool{}
 check(len(profiles)>0 && len(profiles)<=10000)
 check(hash(a)=="f4e9eb2b7771ed955bd12daf47d0ec2cd6d62b145e4d0ba7777b4a1decd66a6b")
 check(hash(b)=="0e05a2d4122ce56abfa36fcef1d6d43447989f293691aaaf9dc38063d2b33761")
 da,ra,pa:=split(a);db,rb,pb:=split(b)
 check(da==db && pa==pb && emitShared(ra)==emitShared(rb))
 plan:=map[string]string{"order":sequence(ra,"order"),"override":sequence(rb,"override")}
 check(plan["order"]=="MZ" && plan["override"]=="MPZ")
 for i,target:=range profiles{
  p,ok:=plan[target];check(ok);profiles[i]=p;used[p]=true
 }
 page:=read(filepath.Join(root,"public","course-"+pin+".js"))
 check(hash(page)==pin && between(page,pkg+"registry.ts",pkg+"course.ts")==rb)
 code:=map[string]string{"MZ":strings.Replace(page,rb,ra,1),"MPZ":page,"shared":strings.Replace(page,rb,emitShared(rb),1)}
 check(hash(code["MZ"])=="a80ea7013c330f4b0f691ac88085dc727bbf6dc73f75140b7cd15619d0d20389")
 check(hash(code["shared"])=="46e8ffada70ff385ca0ba59aeabaac48727c49b8288d162efb5079ee9e9b990b")
 for key,v:=range code{
  check(strings.Count(v,"play.onclick=async()=>{")==1 && strings.Count(v,"stop.onclick=cancel;")==1)
  code[key]=strings.Replace(strings.Replace(v,"play.onclick=async()=>{","play.onclick=async function onPlay(e){if(e?.currentTarget!==play||play.onclick!==onPlay)return;",1),"stop.onclick=cancel;","stop.onclick=function onStop(e){if(e?.currentTarget===stop&&stop.onclick===onStop)cancel()};",1)
 }
 must(os.Mkdir(out,0755))
 report,e:=os.Create(filepath.Join(out,"downloads.jsonl"));must(e);enc:=json.NewEncoder(report)
 put:=func(p,data,why string){
  path:=filepath.Join(out,"public",p)
  must(os.MkdirAll(filepath.Dir(path),0755));must(os.WriteFile(path,[]byte(data),0644))
  check(read(path)==data);must(enc.Encode(row{p,hash(data),len(data),why}))
 }
 if mode=="shared"{used=map[string]bool{"shared":true}}
 for _,key:=range []string{"MPZ","MZ","shared"}{
  if used[key]{s:=code[key];put("course-"+hash(s)+".js",s,"Open startup "+key+" and controls")}
 }
 rows:=strings.Split(strings.TrimSuffix(read(filepath.Join(root,"downloads.jsonl")),"\n"),"\n")
 check(len(rows)==3*len(profiles)+1)
 n:=0
 for _,line:=range rows{
  var r row;must(json.Unmarshal([]byte(line),&r))
  if r.Path=="course-"+pin+".js"{continue}
  check(filepath.IsLocal(r.Path))
  data:=read(filepath.Join(root,"public",r.Path));check(hash(data)==r.SHA && len(data)==r.Bytes)
  if strings.HasSuffix(r.Path,".html"){
   check(n<len(profiles) && r.Path==fmt.Sprintf("course/%d/index.html",n+1))
   key:=profiles[n];n++;r.Why="Open selected titles and startup "+key
   check(strings.Count(data,tag(page))==1 && strings.Count(data,"<script")==1 && strings.Count(data,"<meta data-course=")==1 && !strings.Contains(data,"data-steps"))
   if mode=="shared"{
    data=strings.Replace(data,"<meta data-course=",`<meta data-steps="`+key+`" data-course=`,1);key="shared"
   }
   data=strings.Replace(data,tag(page),tag(code[key]),1)
  }else{check(r.Path=="cues-"+r.SHA+".bin")}
  put(r.Path,data,r.Why)
 }
 check(n==len(profiles));must(report.Close())
}
