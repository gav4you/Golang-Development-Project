// Closed-fixture packaging stage. Never replace these pins with unchecked rewrites.
package main

import (
 "bytes"
 "compress/gzip"
 "crypto/sha256"
 _ "embed"
 "encoding/base64"
 "encoding/json"
 "fmt"
 "os"
 "path/filepath"
 "strings"
)

//go:embed binding.js
var binding string

//go:embed data.js
var data string

func must(err error) { if err != nil { panic(err) } }
func hash(s string) string { return fmt.Sprintf("%x", sha256.Sum256([]byte(s))) }
func main() {
 if len(os.Args)!=4 { panic("usage: export leaf-dir token|data new-dir") }
 root,mode,dest:=os.Args[1],os.Args[2],os.Args[3]
 if mode!="token" && mode!="data" { panic("unsupported export") }
 read:=func(file,digest string) string {
  b,err:=os.ReadFile(filepath.Join(root,file));must(err)
  if hash(string(b))!=digest { panic("unreviewed input: "+file) }
  return string(b)
 }
 const coreID="19af3262cc60779356590b4d7ba878cd904b1155c795c5737d35323afbbe940c"
 const actionID="52c3e609210e3f480886dd38e70cef0b97f050df4b0a7e53b6232dc7bf93e2b9"
 const page="course/1/index.html"
 coreName:="course-"+coreID+".js"
 name:="action-"+actionID+".js"
 html:=read(page,"02f6cd1582ab323f8c4fba13a4e90670a71120cfe64036601c95d08462342289")
 js:=read(coreName,coreID)
 body:=read(name,actionID)
 core,_,ok:=strings.Cut(js,"const btn=")
 if !ok { panic("missing binding") }
 loader:="async function load(){const m=await import('./"+name+"');return ()=>m.run(g0,g1)}\n"
 reason:="Play requests a function with 100 cue IDs"
 if mode=="data" {
  start:=strings.Index(body," [000:")
  finish:=strings.LastIndex(body,"]")+1
  if start<0 || finish-start!=7100 { panic("cue shape") }
  body=body[start:finish]
  name="cues-"+hash(body)+".txt"
  sum:=sha256.Sum256([]byte(body))
  loader=strings.NewReplacer("@FILE@",name,"@SRI@","sha256-"+base64.StdEncoding.EncodeToString(sum[:])).Replace(data)
  reason="Play fetches verified cue text before calling Go state functions"
 }
 core+=loader+binding
 newName:="course-"+hash(core)+".js"
 html=strings.Replace(html,coreName,newName,1)
 html=strings.Replace(html,"</button>",`</button> <button id="cancel" disabled>Cancel</button>`,1)
 must(os.Mkdir(dest,0755))
 report:=map[string]any{}
 write:=func(file,content,why string) {
  p:=filepath.Join(dest,"public",file)
  must(os.MkdirAll(filepath.Dir(p),0755))
  must(os.WriteFile(p,[]byte(content),0644))
  var b bytes.Buffer
  z,err:=gzip.NewWriterLevel(&b,9);must(err)
  _,err=z.Write([]byte(content));must(err);must(z.Close())
  report[file]=map[string]any{"sha256":hash(content),"decoded":len(content),"goGzip9":b.Len(),"why":why}
 }
 write(page,html,"direct course navigation")
 write(newName,core,"course.Open, ordered registration and Play cancellation")
 write(name,body,reason)
 b,err:=json.MarshalIndent(report,"","  ");must(err)
 must(os.WriteFile(filepath.Join(dest,"report.json"),b,0644))
}
