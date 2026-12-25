// Offline postprocessor restricted to the reviewed full-document course profile.
package main

import (
 "bytes"
 "encoding/base64"
 "strings"
 "crypto/sha256"
 _ "embed"
 "encoding/json"
 "fmt"
 "os"
 "path/filepath"
 "strconv"
)

//go:embed plan/page.json
var recipe []byte

type step struct { Name string; Start, End int }
type plan struct { Input, Output string; Bytes int; Drops []step }
type row struct {
 Path string `json:"path"`
 SHA string `json:"sha256"`
 Bytes int `json:"bytes"`
 Why string `json:"why"`
}

func must(err error){if err!=nil{panic(err)}}
func check(t bool){if !t{panic("unreviewed full-page input or plan")}}
func hash(b []byte)string{return fmt.Sprintf("%x",sha256.Sum256(b))}
func read(s string)[]byte{b,e:=os.ReadFile(s);must(e);return b}
func number(s string)int{x,e:=strconv.Atoi(s);must(e);return x}

func main(){
 check(len(os.Args)==5)
 dir,out,n,rev:=os.Args[1],os.Args[2],number(os.Args[3]),number(os.Args[4])
 check(n>0 && n<=10000 && (rev==1||rev==2))
 check(hash(recipe)=="960efaf346496272f3226b5c9fcc9b029691e6819629321549118d9fa57b6248")
 var p plan
 must(json.Unmarshal(recipe,&p))
 old:="course-"+p.Input+".js"
 code:=read(filepath.Join(dir,old))
 check(hash(code)==p.Input && len(p.Drops)==14)
 var b bytes.Buffer
 cursor:=0
 for _,r:=range p.Drops {
  check(cursor<=r.Start && r.Start<r.End && r.End<=len(code))
  b.Write(code[cursor:r.Start]);cursor=r.End
 }
 b.Write(code[cursor:])
 check(b.Len()==p.Bytes && hash(b.Bytes())==p.Output)
 must(os.Mkdir(out,0755))
 log,e:=os.Create(filepath.Join(out,"downloads.jsonl"));must(e)
 enc:=json.NewEncoder(log)
 put:=func(path string,data []byte,reason string){
  name:=filepath.Join(out,"public",path)
  must(os.MkdirAll(filepath.Dir(name),0755))
  must(os.WriteFile(name,data,0644))
  check(bytes.Equal(read(name),data))
  must(enc.Encode(row{path,hash(data),len(data),reason}))
 }
 script:="course-"+p.Output+".js"
 put(script,b.Bytes(),"Open verified Go startup, registry and controls")
 sum:=sha256.Sum256(b.Bytes())
 integrity:="sha256-"+base64.StdEncoding.EncodeToString(sum[:])
 for c:=1;c<=n;c++ {
  for v:=1;v<=2;v++ {
   var payload bytes.Buffer
   payload.Write([]byte{0,0,byte(c>>8),byte(c),0,0,0,byte(v)})
   for j:=0;j<100;j++ {
    id:=strconv.Itoa(100*(c-1)+j)
    if j==0&&v==2{id+="edit"}
    h:=sha256.Sum256([]byte(id));payload.Write(h[:])
   }
   digest:=hash(payload.Bytes())
   key:="cues-"+digest+".bin"
   check(bytes.Equal(read(filepath.Join(dir,key)),payload.Bytes()))
   put(key,payload.Bytes(),fmt.Sprintf("Play course %d revision %d",c,v))
   if v!=rev{continue}
   path:=fmt.Sprintf("course/%d/index.html",c)
   html:=read(filepath.Join(dir,path))
   meta:=fmt.Sprintf(`<meta data-course="%d" data-revision="%d" data-cues="%s">`,c,v,digest)
   check(bytes.Count(html,[]byte(old))==1&&bytes.Contains(html,[]byte(meta)))
   var page strings.Builder
   fmt.Fprintf(&page,`<!doctype html><meta charset=utf-8><link rel=icon href="data:,">%s<title>Course %d</title><h1>Course %d</h1><ol>`,meta,c,c)
   for j:=1;j<=100;j++ {fmt.Fprintf(&page,`<li>Lesson %d in course %d</li>`,j,c)}
   page.WriteString(`</ol><output></output> <button disabled>Play</button> <button id="cancel" disabled>Cancel</button>`)
   // Only this exact grammar is accepted. No other earlier script or preload.
   check(string(html)==page.String()+`<script type=module src="../../`+old+`"></script>`)
   prefix:=strings.Replace(page.String(),"<output>","<output>Play unavailable. If this persists, reload the page.",1)
   tag:=fmt.Sprintf(`<script type=module integrity="%s" src="../../%s"></script>`,integrity,script)
   put(path,[]byte(prefix+tag),"Open selected titles and entry integrity")
  }
 }
 must(log.Close())
}
