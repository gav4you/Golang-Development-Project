package main

import (
 "bytes"
 "fmt"
 "os"
 "os/exec"
 "path/filepath"
 "strings"
)
// Run from the kit root. Compare the packed cue representation to the original
// Go action contract, including the second mutation of the owner registry.
func cueText(b []byte)string{
 var s strings.Builder
 require(len(b)==3208,"unexpected packed length")
 for i:=0;i<100;i++{fmt.Fprintf(&s," [%03d:%x]",10*i,b[8+32*i:40+32*i])}
 return s.String()
}
func samples(out string){
 base:=cueText(packed(1,1))
 for _,id:=range []int{1,2,50,100,5000,10000}{
  for v:=1;v<=2;v++{
   d:=filepath.Join(out,fmt.Sprintf("%d-%d",id,v))
   must(os.MkdirAll(d,0755))
   src:=filepath.Join(d,"src")
   must(os.CopyFS(src,os.DirFS("seed/src")))
   title:=fmt.Sprintf("Course %d ",id)
   text:=cueText(packed(id,v))
   edit:=func(file,old,new string){
    file=filepath.Join(src,file)
    b:=string(read(file))
    require(strings.Count(b,old)==1,"fixture changed")
    must(os.WriteFile(file,[]byte(strings.Replace(b,old,new,1)),0644))
   }
   edit("course/course.go","Course 1 ",title)
   edit("player/player.go",base,text)
   exe:=filepath.Join(d,"native")
   build:=exec.Command("go","build","-trimpath","-o",exe,".")
   build.Dir=src
   build.Stderr=os.Stderr
   must(build.Run())
   cmd:=exec.Command(exe)
   cmd.Env=append(os.Environ(),"GODEBUG=inittrace=1")
   var trace bytes.Buffer
   cmd.Stderr=&trace
   actual,err:=cmd.Output()
   must(os.WriteFile(filepath.Join(d,"trace.txt"),trace.Bytes(),0644))
   must(os.WriteFile(filepath.Join(d,"out.txt"),actual,0644))
   must(err)
   expected:=strings.NewReplacer("Course 1 ",title,base,text).Replace(string(read("seed/native.txt")))
   require(expected==string(actual),"native course result changed")
  }
 }
}
