#!/bin/sh
# Instrument a separate copy after native checks. Output only callback tags.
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
func Retained() string {
 var tags string
 for _,f:=range saved { s:=f(); tags+=s[len(s)-1:] }
 return tags
}
GO
 cat >native.go <<'GO'
package main
import (
 "fmt"
 "example.org/div13/course"
 "example.org/div13/registry"
)
func main(){fmt.Println(course.Open());fmt.Println(course.Play());fmt.Println(course.Play());fmt.Println(registry.Retained())}
GO
 go build -trimpath -o ../retained .
 ../retained >../observed.txt
 head -n 3 ../observed.txt | cmp ../out -
 case "$x" in order) result=MZ;; override) result=MPZ;; esac
 test "$(tail -n 1 ../observed.txt)" = "$result"
 )
done
