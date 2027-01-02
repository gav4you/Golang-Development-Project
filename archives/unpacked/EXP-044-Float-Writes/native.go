// Optional independent native check. Run with the generated vector directory.
package main
import (
 "encoding/binary"
 "fmt"
 "math"
 "os"
 "path/filepath"
)
func main() {
 for _,name:=range []string{"oldS","oldU","newS","newU"} {
  b,err:=os.ReadFile(filepath.Join(os.Args[1],name))
  if err!=nil || len(b)==0 || len(b)%16!=0 {panic(name)}
  e:=binary.LittleEndian
  for i:=0;i<len(b);i+=16 {
   x:=e.Uint64(b[i:])
   a,z:=float32(x),float32(float64(x))
   if name[len(name)-1]=='S' {a,z=float32(int64(x)),float32(float64(int64(x)))}
   if math.Float32bits(a)!=e.Uint32(b[i+8:]) || math.Float32bits(z)!=e.Uint32(b[i+12:]) {panic(fmt.Sprintf("%s row %d",name,i/16))}
  }
  fmt.Println(name,len(b)/16)
 }
}
