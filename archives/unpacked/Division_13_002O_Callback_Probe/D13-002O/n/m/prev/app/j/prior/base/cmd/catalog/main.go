// Offline fixture exporter. Both content revisions share exactly one pinned code graph.
package main

import (
 "bytes"
 "crypto/sha256"
 _ "embed"
 "encoding/binary"
 "encoding/json"
 "fmt"
 "os"
 "path/filepath"
 "strconv"
 "strings"
)
//go:embed loader.js
var loader string
func must(err error){if err!=nil{panic(err)}}
func require(v bool,msg string){if !v{panic(msg)}}
func number(s string)int{v,e:=strconv.Atoi(s);must(e);return v}
func read(p string)[]byte{b,e:=os.ReadFile(p);must(e);return b}
func hash(b []byte)string{return fmt.Sprintf("%x",sha256.Sum256(b))}
func packed(course,version int)[]byte{
 b:=make([]byte,3208)
 binary.BigEndian.PutUint32(b,uint32(course))
 binary.BigEndian.PutUint32(b[4:],uint32(version))
 for i:=0;i<100;i++{
  s:=strconv.Itoa((course-1)*100+i)
  if i==0&&version==2{s+="edit"}
  id:=sha256.Sum256([]byte(s))
  copy(b[8+32*i:],id[:])
 }
 return b
}
func main(){
 if len(os.Args)==3&&os.Args[1]=="samples"{samples(os.Args[2]);return}
 selector:=len(os.Args)==8&&os.Args[5]=="select"
 guard:=selector||(len(os.Args)==6&&os.Args[5]=="guard")
 visits:=guard||(len(os.Args)==6&&os.Args[5]=="visit")
 require(len(os.Args)==5||visits,"catalog stage/packed/public new-dir count active")
 src,dst:=os.Args[1],os.Args[2]
 count,active:=number(os.Args[3]),number(os.Args[4])
 require(count>0&&count<=10000&&(active==1||active==2),"unsupported fixture")
 const jsPin="d78f9bfcccda0cae34e28f50f5d453da4ac65db2f0d9abe3d162f9052075bf28"
 in:=read(filepath.Join(src,"course-"+jsPin+".js"))
 require(hash(in)==jsPin,"changed stage")
 original:=read(filepath.Join(src,"cues-7bb65cc1cee0010e958ebf1cc841823132fac97d05028e536c8612801eb5d74e.bin"))
 require(bytes.Equal(original,packed(1,1)[8:]),"cue model mismatch")
 doc:=read(filepath.Join(src,"course/1/index.html"))
 require(hash(doc)=="2ae73212352a122ed18e7e952bb28e172413e95d47cdf6ecf502129d12c147ea","changed document")
 pre,tail,ok:=strings.Cut(string(in),"let cues;\nasync function load(signal)")
 require(ok,"missing packed loader")
 pre=strings.Replace(pre,"function Open() {\n  return \"Course 1 \"","function Open(n) {\n  return \"Course \"+n+\" \"",1)
 i:=strings.Index(tail,"const play=document.querySelector")
 require(i>=0,"missing controls")
 code:=[]byte(pre+loader+strings.Replace(tail[i:],"out.textContent=Open();","out.textContent=Open(course);",1))
 require(hash(code)=="1c730d5977520613ea8a78f99d425d779d84319389129367156ebee122745e91","unreviewed runtime")
 if visits {code=visit(code)}
 if guard {code=guarded(code)}
 if selector {code=selected(code)}
 must(os.Mkdir(dst,0755))
 public:=filepath.Join(dst,"public")
 log,e:=os.Create(filepath.Join(dst,"downloads.jsonl"));must(e)
 enc:=json.NewEncoder(log)
 var total int64
 put:=func(path string,b []byte,c,v int,why string){
  name:=filepath.Join(public,path)
  must(os.MkdirAll(filepath.Dir(name),0755));must(os.WriteFile(name,b,0644))
  require(bytes.Equal(read(name),b),"write mismatch")
  total+=int64(len(b))
  must(enc.Encode(map[string]any{"course":c,"revision":v,"path":path,"sha256":hash(b),"bytes":len(b),"why":why}))
 }
 name:="course-"+hash(code)+".js"
 put(name,code,0,0,"Open, registry initialization and guarded controls for all pages")
 for c:=1;c<=count;c++{
  for v:=1;v<=2;v++{
   b:=packed(c,v)
   why:="Play on retained page"
   if v==active{why="Play on current page"}
   put("cues-"+hash(b)+".bin",b,c,v,why)
   if v!=active{continue}
   id:=strconv.Itoa(c)
   page:=strings.NewReplacer("Course 1","Course "+id,"in course 1<","in course "+id+"<","course-"+jsPin+".js",name).Replace(string(doc))
   meta:=fmt.Sprintf(`<meta data-course="%d" data-revision="%d" data-cues="%s"><title>`,c,v,hash(b))
   page=strings.Replace(page,"<title>",meta,1)
   put("course/"+id+"/index.html",[]byte(page),c,v,"Open selected titles and pin the current cue set")
   if selector {put("heads/"+id+".txt",record(id,os.Args[6],os.Args[7],page),c,v,"In-document selection for this course only")}
  }
 }
 must(log.Close());require(total<=1000000000,"fixture budget exceeded")
 fmt.Println("Public bytes",total)
}
