package main

import (
    "fmt"
    "strconv"
    "strings"
)

// The preceding stages already verify the compiler and navigation outputs.
func selected(code []byte) []byte {
    a, b, ok := strings.Cut(string(code), "export async function visit(course,pin){")
    require(ok, "unreviewed navigation signature")
    const reply = "  const reply=await fetch(url,"
    _, tail, ok := strings.Cut(b,reply)
    require(ok,"missing page check")
    tail = strings.Replace(tail,"  history.pushState","  if(!validWindow(issued))return 'expired';\n  history.pushState",1)
    next := []byte(a+string(read("../../../selection.js"))+reply+tail)
    require(hash(next)=="b233d1cb2a9e86f655f4ac5e5736ae70a25320706708695d4fbeb3a73094fd7f","unreviewed selector")
    return next
}
func record(id,gen,issued,page string) []byte {
    g,e:=strconv.ParseUint(gen,10,64)
    must(e)
    t,e:=strconv.ParseUint(issued,10,64)
    must(e)
    require(g>0 && g<1000000000000000 && t>=1000000000 && t<10000000000,"bad publication")
    return []byte(fmt.Sprintf("%s %d %d %s",id,g,t,hash([]byte(page))))
}
