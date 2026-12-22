// Reviewed fixture adapter. A changed compiler output requires a new review.
package main

import (
 "bytes"
 "compress/gzip"
 "crypto/sha256"
 _ "embed"
 "encoding/base64"
 "encoding/hex"
 "regexp"
 "encoding/json"
 "fmt"
 "os"
 "path/filepath"
 "strings"
)

//go:embed pack.js
var pack string

//go:embed ui.js
var ui string

//go:embed index.html
var html string

type pin struct{ js, native string }
var accepted = map[string]pin{
 "order":{"f4e9eb2b7771ed955bd12daf47d0ec2cd6d62b145e4d0ba7777b4a1decd66a6b","a7c9e8db677ad1f55c5d11bd0269622f7e57d8fd52433a4955c26b85175abb09"},
 "override":{"0e05a2d4122ce56abfa36fcef1d6d43447989f293691aaaf9dc38063d2b33761","0e8638ce661b77f874b7b426360a8b7154f00d0373da28104d486d3917fbb5ad"},
}
func must(err error){if err!=nil{panic(err)}}
func hash(s string) string {return fmt.Sprintf("%x",sha256.Sum256([]byte(s)))}
func read(file string) string {b,err:=os.ReadFile(file);must(err);return string(b)}
func size(s string)int{
 var b bytes.Buffer
 z,err:=gzip.NewWriterLevel(&b,9);must(err)
 _,err=z.Write([]byte(s));must(err);must(z.Close())
 return b.Len()
}
func require(ok bool,why string){if !ok{panic(why)}}
func main(){
 require(len(os.Args)==6,"usage: split order|override div13.js native.txt bundle|auto|packed new-dir")
 name,mode,dst:=os.Args[1],os.Args[4],os.Args[5]
 pin,ok:=accepted[name];require(ok,"unknown case")
 input:=read(os.Args[2])
 require(hash(input)==pin.js && hash(read(os.Args[3]))==pin.native,"unreviewed JS or native output")
 require(mode=="auto"||mode=="bundle"||(mode=="packed"&&name=="override"),"mode")
 core,tail,ok:=strings.Cut(input,"// example.org/div13.ts\n")
 require(ok&&strings.Contains(tail,"runMain(main);"),"CLI shape")
 const play="function Play() {\n  return Start();\n}\n"
 start:=strings.Index(core,"function Start() {")
 require(start>=0&&strings.Count(core,play)==1,"entry shape")
 end:=strings.Index(core[start:],"\n}\n")
 require(end>=0,"function shape");end+=start+3
 work:=core[start:end]
 eager:=strings.Replace(core[:start]+core[end:],play,"",1)
 if name=="override"{require(strings.Contains(eager,"  InstallP();\n"),"lost player registration")}
 action:="export function run(CountPlay,Dispatch){\n"+work+play+"return Play();\n}\n"
 actionName:="action-"+hash(action)+".js"
 bind:=func(s,loader string) string{return s+"\n{\n"+loader+ui+"}\n"}
 bundle:=bind(core,"async function load(){return Play}\n")
 split:=bind(eager,"async function load(){const m=await import('./"+actionName+"');return ()=>m.run(CountPlay,Dispatch)}\n")
 page:=func(code string)string{return strings.Replace(html,"@ENTRY@","course-"+hash(code)+".js",1)}
 opening:=func(code string)int{return size(code)+size(page(code))}
 use:=mode=="auto"&&opening(split)<opening(bundle)
 js:=bundle
 reason:="GoESM runtime, startup, Open, controls and player"
 if use{
  js=split
  reason="GoESM runtime, all startup including registry, Open and guarded controls"
 }
 var binary,asset string
 if mode=="packed" {
  matches:=regexp.MustCompile(` \[([0-9]{3}):([a-f0-9]{64})\]`).FindAllStringSubmatch(work,-1)
  require(len(matches)==100,"cue count")
  var buf bytes.Buffer
  for i,m:=range matches {
   require(m[1]==fmt.Sprintf("%03d",10*i),"cue order")
   b,err:=hex.DecodeString(m[2]);must(err)
   _,err=buf.Write(b);must(err)
  }
  binary=buf.String()
  sum:=sha256.Sum256(buf.Bytes())
  asset="cues-"+hash(binary)+".bin"
  loader:=strings.NewReplacer("@BIN@",asset,"@HASH@",base64.StdEncoding.EncodeToString(sum[:])).Replace(pack)
  js=bind(eager,loader)
  reason="GoESM runtime, startup, Open and guarded Play with verified cue decoding"
 }
 require(size(js)<=50000&&opening(js)<=150000,"provisional opening budget")
 must(os.Mkdir(dst,0755))
 files:=map[string]any{}
 put:=func(path,body,why string){
  file:=filepath.Join(dst,"public",path)
  must(os.MkdirAll(filepath.Dir(file),0755))
  must(os.WriteFile(file,[]byte(body),0644))
  files[path]=map[string]any{"sha256":hash(body),"reason":why,"decoded":len(body),"goGzip9":size(body)}
 }
 put("course/1/index.html",page(js),"Selected titles on direct navigation")
 put("course-"+hash(js)+".js",js,reason)
 if use {put(actionName,action,"Play and Start only, bound to owner CountPlay and Dispatch")}
 if mode=="packed" {put(asset,binary,"Play needs 100 packed IDs, 32 bytes each")}
 report:=map[string]any{"case":name,"source":pin.js,"native":pin.native,"split":use||mode=="packed","mode":mode,"chosenOpening":opening(js),"files":files,
 "bundleOpening":opening(bundle),"splitOpening":opening(split),"splitThroughPlay":opening(split)+size(action),
 "scope":"Pinned synchronous fixture. Compare actual host encoding and latency before release."}
 if mode=="packed"{report["chosenThroughPlay"]=opening(js)+size(binary)}
 b,err:=json.MarshalIndent(report,"","  ");must(err)
 must(os.WriteFile(filepath.Join(dst,"report.json"),b,0644))
}
