#!/bin/sh
set -eu
export GOPROXY=off GOTOOLCHAIN=local GOFLAGS=-buildvcs=false GOWORK=off
case "$(go version)" in "go version go1.26.12 "*) ;; *) echo "Need Go 1.26.12"; exit 1;; esac
mkdir "$1"
dest=$(cd "$1" && pwd)
go build -trimpath -o "$dest/builder" build.go
for c in order override barrier; do
 mkdir "$dest/$c"
 cp -R "inputs/$c/src" "$dest/$c/src"
 (cd "$dest/$c/src"; go run . > ../native.txt; "$dest/builder" leaf ../public)
 ref=native.txt
 if [ "$c" = barrier ]; then ref=model.expected; fi
 cmp "$dest/$c/native.txt" "inputs/$c/$ref"
 for p in site/"$c"/leaf/*.js site/"$c"/leaf/course/1/index.html; do
  cmp "$p" "$dest/$c/public/${p#site/$c/leaf/}"
 done
 test "$(find "$dest/$c/public" -name '*.js' | wc -l)" -eq "$(find site/"$c"/leaf -name '*.js' | wc -l)"
 # Retain the build report outside the public tree.
 mv "$dest/$c/public/report.json" "$dest/$c/report.json"
done
cp -R inputs/order/src "$dest/live"
echo 'var Current = Dispatch' >> "$dest/live/registry/callback.go"
sed -i 's/registry.Dispatch()/registry.Current()/' "$dest/live/player/player.go"
(cd "$dest/live"; "$dest/builder" leaf ../blocked)
grep -F 'live binding example.org/div13/registry.Current' "$dest/blocked/report.json"
grep -F '"split": false' "$dest/blocked/report.json"
