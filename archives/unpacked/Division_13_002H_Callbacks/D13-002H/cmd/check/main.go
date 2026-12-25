// This audit is necessary but insufficient for the pinned 002G cut.
// Run only on local trusted fixture modules. It never emits application files.
package main

import (
 "bytes"
 "encoding/json"
 "fmt"
 "go/ast"
 "go/parser"
 "go/token"
 "go/types"
 "io"
 "os"
 "os/exec"
 "path/filepath"
 "sort"
 "strings"
)
const root = "example.org/div13/"
type importer map[string]*types.Package
func (m importer) Import(p string)(*types.Package,error){
 if q:=m[p];q!=nil{return q,nil}
 return nil,fmt.Errorf("unknown dependency %s",p)
}
func must(err error){if err!=nil{panic(err)}}
type unit struct{ImportPath,Dir string; GoFiles,CgoFiles,EmbedFiles,SFiles,SysoFiles []string}
type result struct{
 Policy string `json:"policy"`
 Reason string `json:"reason"`
 Path []string `json:"path"`
 Locations []string `json:"locations"`
}
func inspect() result{
 fs:=token.NewFileSet()
 packages:=importer{}
 uses:=map[types.Object][]*ast.Ident{}
 aliases:=map[*ast.Ident]*types.Var{}
 var playCall *ast.Ident
 cmd:=exec.Command("go","list","-deps","-json","./course")
 cmd.Stderr=os.Stderr
 raw,err:=cmd.Output();must(err)
 dec:=json.NewDecoder(bytes.NewReader(raw))
 for {
  var u unit
  err:=dec.Decode(&u);if err==io.EOF{break};must(err)
  if !strings.HasPrefix(u.ImportPath,root)||len(u.CgoFiles)+len(u.EmbedFiles)+len(u.SFiles)+len(u.SysoFiles)>0{panic("outside fixture scope")}
  var files []*ast.File
  for _,f:=range u.GoFiles{
   node,err:=parser.ParseFile(fs,filepath.Join(u.Dir,f),nil,parser.ParseComments);must(err)
   for _,g:=range node.Comments{for _,c:=range g.List{if strings.HasPrefix(c.Text,"//go:"){panic("directive")}}}
   files=append(files,node)
  }
  info:=types.Info{Uses:map[*ast.Ident]types.Object{},Defs:map[*ast.Ident]types.Object{}}
  conf:=types.Config{Importer:packages}
  pkg,err:=conf.Check(u.ImportPath,fs,files,&info);must(err);packages[u.ImportPath]=pkg
  for i,obj:=range info.Uses{uses[obj]=append(uses[obj],i)}
  if u.ImportPath!=root+"course"{continue}
  leaf:=func(x ast.Expr)*ast.Ident{
   switch e:=x.(type){
   case *ast.Ident:return e
   case *ast.SelectorExpr:
    if i,ok:=e.X.(*ast.Ident);ok{
     if _,ok:=info.Uses[i].(*types.PkgName);ok{return e.Sel}
    }
   }
   return nil
  }
  for _,f:=range files{for _,d:=range f.Decls{
   switch v:=d.(type){
   case *ast.GenDecl:
    if v.Tok!=token.VAR{continue}
    for _,spec:=range v.Specs{
     s:=spec.(*ast.ValueSpec)
     if len(s.Names)!=1||len(s.Values)!=1||s.Type!=nil{continue}
     target,ok:=info.Defs[s.Names[0]].(*types.Var)
     if !ok||target.Exported()||target.Name()=="_"||target.Parent()!=pkg.Scope(){continue}
     if origin:=leaf(s.Values[0]);origin!=nil{aliases[origin]=target}
    }
   case *ast.FuncDecl:
    if v.Name.Name!="Play"||v.Recv!=nil||v.Body==nil||len(v.Body.List)!=1{continue}
    r,ok:=v.Body.List[0].(*ast.ReturnStmt)
    if !ok||len(r.Results)!=1{continue}
    if call,ok:=r.Results[0].(*ast.CallExpr);ok&&len(call.Args)==0{playCall=leaf(call.Fun)}
   }
  }}
 }
 report:=result{Policy:"bundle"}
 deny:=func(reason string)result{report.Reason=reason;return report}
 if packages[root+"player"]==nil||packages[root+"course"]==nil{return deny("entry package missing")}
 start,ok:=packages[root+"player"].Scope().Lookup("Start").(*types.Func)
 if !ok||start.Type().String()!="func() string"{return deny("Start signature")}
 play,ok:=packages[root+"course"].Scope().Lookup("Play").(*types.Func)
 if !ok||play.Type().String()!="func() string"||playCall==nil||len(uses[play])!=0{return deny("Play shape or eager reference")}
 var current types.Object=start
 seen:=map[types.Object]bool{}
 for !seen[current]{
  seen[current]=true
  report.Path=append(report.Path,current.Pkg().Name()+"."+current.Name())
  refs:=uses[current]
  sort.Slice(refs,func(i,j int)bool{return refs[i].Pos()<refs[j].Pos()})
  for _,id:=range refs{
   loc:=fs.PositionFor(id.Pos(),false)
   report.Locations=append(report.Locations,fmt.Sprintf("%s/%s:%d:%d",filepath.Base(filepath.Dir(loc.Filename)),filepath.Base(loc.Filename),loc.Line,loc.Column))
  }
  if len(refs)!=1{return deny(fmt.Sprintf("%s has %d references",current.Name(),len(refs)))}
  if refs[0]==playCall{
   report.Path=append(report.Path,"course.Play")
   report.Policy="split";report.Reason="private single-use chain, still require emission and native checks"
   return report
  }
  alias:=aliases[refs[0]]
  if alias==nil{return deny("reference escapes the private chain")}
  current=alias
 }
 return deny("cycle")
}
func main(){must(json.NewEncoder(os.Stdout).Encode(inspect()))}
