#!/bin/sh
# Compare full returns and live registry state at every saved call.
set -eu
d=$1
for x in order override; do
 cp -R "$d/$x/src" "$d/$x/observed"
 (
 cd "$d/$x/observed"
 sed -i -E '/^func Install[MPZ]\(\)/s/ \}$/; saved = append(saved,handler) }/' registry/callback.go
 test "$(grep -c 'saved = append' registry/callback.go)" = 3
 cat >registry/capture.go <<'GO'
package registry
var saved []func()string
func Retained() []func()string { return saved }
GO
 cat >native.go <<'GO'
package main
import (
 "fmt"
 "example.org/div13/course"
 "example.org/div13/registry"
)
func main(){
 fmt.Println(course.Open())
 fmt.Println(course.Play())
 fmt.Println(course.Play())
 for _,f:=range registry.Retained(){
  result:=f()
  fmt.Println(result)
  fmt.Println(registry.Trace())
 }
}
GO
 go build -trimpath -o ../retained .
 ../retained >../observed.txt
 case "$x" in order) seq="M Z";; override) seq="M P Z";; esac
 cp ../out ../expected.txt
 state=$(sed -n '3s/^Ready \([^ ]*\) .*/\1/p' ../out)
 test -n "$state"
 for tag in $seq; do
  state="$state|$tag"
  printf '%s\n%s\n' "$state" "$state" >>../expected.txt
 done
 cmp ../expected.txt ../observed.txt
 )
done
