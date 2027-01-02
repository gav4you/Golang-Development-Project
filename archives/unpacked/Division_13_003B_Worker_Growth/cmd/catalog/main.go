// Closed-fixture expansion, after D13-002F startup verification.
package main

import (
 "bytes"
 "compress/gzip"
 "crypto/sha256"
 _ "embed"
 "encoding/json"
 "fmt"
 "os"
 "path/filepath"
 "strconv"
 "strings"
)

//go:embed sw.js
var worker string

//go:embed register.js
var registration string

func must(err error) { if err != nil { panic(err) } }
func digest(s string) string { return fmt.Sprintf("%x",sha256.Sum256([]byte(s))) }

func main() {
 if len(os.Args)!=5 { panic("catalog checked-public fresh-output 1|100|10000 plain|worker") }
 src,dst,mode:=os.Args[1],os.Args[2],os.Args[4]
 n,err:=strconv.Atoi(os.Args[3]); must(err)
 if (n!=1 && n!=100 && n!=10000) || (mode!="plain" && mode!="worker") { panic("fixture only") }
 read:=func(name,sum string) string {
  b,err:=os.ReadFile(filepath.Join(src,name)); must(err)
  if digest(string(b))!=sum { panic("unknown input "+name) }
  return string(b)
 }
 const entryID="0dd7fca6b52bd8d828984026ea8789466c736a0e45567a9d5032e491832197ae"
 const playID="52c3e609210e3f480886dd38e70cef0b97f050df4b0a7e53b6232dc7bf93e2b9"
 originalEntry:="course-"+entryID+".js"
 originalPlay:="action-"+playID+".js"
 page:=read("course/1/index.html","5e9c21380bbef91962eeb4e718e0b7513d6647fc91d6a4339c023d7d45b1ab91")
 entry,action:=read(originalEntry,entryID),read(originalPlay,playID)
 i,j:=strings.Index(action," [000:"),strings.LastIndex(action,"]")+1
 if i<0 || j-i!=7100 { panic("cue shape changed") }
 must(os.Mkdir(dst,0755))
 report,err:=os.Create(filepath.Join(dst,"downloads.jsonl")); must(err)
 enc:=json.NewEncoder(report)
 var buf bytes.Buffer
 z,err:=gzip.NewWriterLevel(&buf,9); must(err)
 put:=func(c int,name,s,why string){
  path:=filepath.Join(dst,"public",name)
  must(os.MkdirAll(filepath.Dir(path),0755))
  must(os.WriteFile(path,[]byte(s),0644))
  buf.Reset(); z.Reset(&buf)
  _,err:=z.Write([]byte(s)); must(err); must(z.Close())
  must(enc.Encode(map[string]any{"course":c,"path":name,"why":why,"sha256":digest(s),"decoded":len(s),"goGzip9":buf.Len()}))
 }
 if mode=="worker" { put(0,"sw.js","const directory=null;\n"+worker,"All courses, optional registration and update check") }
 for c:=1;c<=n;c++ {
  var cues,titles strings.Builder
  for l:=0;l<100;l++ {
   fmt.Fprintf(&cues," [%03d:%s]",10*l,digest(strconv.Itoa((c-1)*100+l)))
   fmt.Fprintf(&titles,"<li>Lesson %d in course %d</li>",l+1,c)
  }
  body:=action[:i]+cues.String()+action[j:]
  if c==1 && body!=action { panic("anchor changed") }
  lazy:="action-"+digest(body)+".js"
  js:=strings.ReplaceAll(entry,"Course 1 ",fmt.Sprintf("Course %d ",c))
  js=strings.ReplaceAll(js,originalPlay,lazy)
  if mode=="worker" { js+=registration }
  eager:="course-"+digest(js)+".js"
  doc:=strings.ReplaceAll(page,"Course 1",fmt.Sprintf("Course %d",c))
  doc=strings.ReplaceAll(doc,originalEntry,eager)
  doc=strings.ReplaceAll(doc,"<output>","<ol>"+titles.String()+"</ol><output>")
  put(c,fmt.Sprintf("course/%d/index.html",c),doc,"Navigation and selected titles")
  put(c,eager,js,"Open, startup and Play controls")
  put(c,lazy,body,"Only Play requests these cues")
 }
 must(report.Close())
}
