from pathlib import Path
import json
root=Path(__file__).resolve().parent
fixtures=[
("arithmetic","common","-2,-1,6",'a,b:= -7,3; fmt.Printf("%d,%d,%d",a/b,a%b,2*b)','','Integer division truncates toward zero; remainder sign follows dividend.'),
("int64","common","-9223372036854775808,9007199254740993",'var x int64=9223372036854775807; x++; var y int64=9007199254740993; fmt.Printf("%d,%d",x,y)','','Signed overflow and integers above JavaScript safe-number range.'),
("uint64","common","0,18446744073709551615",'var x uint64=18446744073709551615; fmt.Printf("%d,%d",x+1,x)','','Unsigned 64-bit overflow.'),
("struct_copy","common","1,9",'a:=Point{1}; b:=a; b.X=9; fmt.Printf("%d,%d",a.X,b.X)','type Point struct{X int}','Struct value copying must not alias.'),
("pointer","common","9,9",'a:=Point{1}; p:=&a; p.X=9; fmt.Printf("%d,%d",a.X,p.X)','type Point struct{X int}','Pointer identity and writes.'),
("slice_alias","common","8,8,7",'a:=[]int{1,2,3}; b:=a[1:]; b[0]=8; c:=append(b,7); fmt.Printf("%d,%d,%d",a[1],b[0],c[2])','','Slice backing storage and append.'),
("array_copy","common","1,7",'a:=[2]int{1,2}; b:=a; b[0]=7; fmt.Printf("%d,%d",a[0],b[0])','','Array copies do not share mutations.'),
("map_nil","common","true,false,0,false,5,true",'var m map[string]int; v,ok:=m["x"]; n:=map[string]int{"x":5}; w,yes:=n["x"]; fmt.Printf("%t,%t,%d,%t,%d,%t",m==nil,n==nil,v,ok,w,yes)','','Missing keys and nil versus allocated maps.'),
("typed_nil","common","false,true",'var p *Point; var i any=p; _,ok:=i.(*Point); fmt.Printf("%t,%t",i==nil,ok)','type Point struct{X int}','Typed nil in non-nil interface and type assertion.'),
("interface_dispatch","common","12,ok",'var a S=Counter{4}; n:=a.Triple(); _,ok:=a.(Counter); if ok {fmt.Printf("%d,ok",n)} else {fmt.Printf("%d,bad",n)}','type S interface{Triple() int}; type Counter struct{N int}; func(c Counter) Triple() int{return c.N*3}','Interface method dispatch and type assertion.'),
("closure","common","3,6",'f:=acc(); fmt.Printf("%d,%d",f(3),f(3))','func acc()func(int)int{n:=0; return func(x int)int{n+=x;return n}}','Closures retain mutable captured state.'),
("generics","common","9,hello",'fmt.Printf("%d,%s",last([]int{2,9}),last([]string{"a","hello"}))','func last[T any](v []T)T{return v[len(v)-1]}','Generic types and instantiation.'),
("defer_recover","common","caught,after",'func(){defer func(){if recover()!=nil{fmt.Print("caught,")}}(); panic("test")}(); fmt.Print("after")','','Deferred recovery resumes outer call.'),
("defer_lifo","common","321",'func(){defer fmt.Print(1);defer fmt.Print(2);fmt.Print(3)}()','','Defer execution order.'),
("channel","common","42,false",'c:=make(chan int); go func(){c<-42;close(c)}(); v:=<-c; _,ok:=<-c; fmt.Printf("%d,%t",v,ok)','','Unbuffered channel, goroutine and closed-channel semantics.'),
("select","common","7",'c:=make(chan int,1);c<-7;select{case n:=<-c:fmt.Print(n);default:fmt.Print("bad")}','','Select with one ready channel.'),
("utf8","common","6,3,195",'s:="é雪a"; fmt.Printf("%d,%d,%d",len(s),len([]rune(s)),s[0])','','UTF-8 bytes vs Unicode rune length.'),
("reflect","common","N,int,9",'p:=Point{9};r:=reflect.ValueOf(p);t:=r.Type().Field(0); fmt.Printf("%s,%s,%d",t.Name,t.Type.Kind(),r.Field(0).Int())','type Point struct{N int}','Reflection on struct field and value.'),
("json","common","{\"n\":7}",'b,e:=json.Marshal(struct{N int `json:"n"`}{7});if e!=nil{panic(e)};fmt.Print(string(b))','','Standard library JSON struct tags.'),
("timer","common","fired",'<-time.After(time.Millisecond);fmt.Print("fired")','','Async timer wakes correctly, no speed assertion.'),
("modern_loop_binding","modern","012",'var fs []func()int; for i:=0;i<3;i++{fs=append(fs,func()int{return i})};for _,f:=range fs{fmt.Print(f())}','','Go 1.22 per-iteration variable semantics.'),
("modern_range_int","modern","012",'for i:=range 3{fmt.Print(i)}','','Go 1.22 range-over-integer syntax.')
]
entries=[]
for name,profile,expected,body,decl,note in fixtures:
    d=root/'fixtures'/profile/name;d.mkdir(parents=True,exist_ok=True)
    imports=['fmt']
    if name=='reflect':imports+=['reflect']
    if name=='json':imports+=['encoding/json']
    if name=='timer':imports+=['time']
    # Unique per-fixture modules, compatible with old Go baseline; explicit language semantics.
    (d/'go.mod').write_text('module example.com/qualification/'+name+'\n\ngo '+('1.21' if profile=='common' else '1.22')+'\n')
    (d/'main.go').write_text('package main\n\nimport (\n'+''.join('\t'+json.dumps(i)+'\n' for i in imports)+')\n\n'+decl+'\n\nfunc main() {\n\tfmt.Print("QUAL:'+name+':")\n\t'+body+'\n\tfmt.Println()\n}\n')
    entries.append(dict(id=name,profile=profile,expected='QUAL:'+name+':'+expected,description=note))
(root/'manifest.json').write_text(json.dumps(entries,indent=2,ensure_ascii=False)+'\n')
print(f'Generated {len(entries)} isolated fixtures')
