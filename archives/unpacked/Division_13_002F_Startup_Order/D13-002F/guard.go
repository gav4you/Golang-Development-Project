package main

import (
 "fmt"
 "sort"
 "strings"
)

// For local, ASCII fixture imports only. Attribute no symbol to an omitted package.
func taskName(path string) string {
 d := strings.LastIndexByte(path,'/')+1
 return path[:d] + strings.ReplaceAll(path[d:],".","%2e") + "..inittask"
}

// Conservative diagnostic at emitter scope. The fixture's registry and installers
// have observable init functions. Unmodeled optimizations still need native traces.
func startupCheck() map[string]any {
 kept, done := map[string]bool{},map[string]bool{}
 var expected, simulated, omitted []string
 for _, n := range order {
  p := pkgs[n]
  if len(p.reasons)>0 {
   expected=append(expected,n)
   kept[n]=true
  }
  for _, dep:=range p.Imports {
   if kept[dep] {kept[n]=true}
  }
  if !kept[n] {omitted=append(omitted,n)}
 }
 for len(done)<len(kept) {
  var candidates []string
  for n:=range kept {
   if done[n] {continue}
   ready:=true
   for _,dep:=range pkgs[n].Imports {
    if kept[dep] && !done[dep] {ready=false}
   }
   if ready {candidates=append(candidates,n)}
  }
  check(len(candidates)>0,"startup task cycle")
  sort.Slice(candidates,func(i,j int)bool{return taskName(candidates[i])<taskName(candidates[j])})
  n:=candidates[0]
  done[n]=true
  if len(pkgs[n].reasons)>0 {simulated=append(simulated,n)}
 }
 if strings.Join(expected,"\n")!=strings.Join(simulated,"\n") {
  panic(fmt.Sprintf("startup order risk before emission: path=%v taskModel=%v omitted=%v; supply explicit source precedence and verify native output",expected,simulated,omitted))
 }
 return map[string]any{"method":"local task model only","pathOrder":expected,"taskModel":simulated,"omitted":omitted}
}
