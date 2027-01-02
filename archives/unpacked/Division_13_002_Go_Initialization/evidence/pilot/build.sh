#!/bin/sh
set -eu
export GOFLAGS=-buildvcs=false GOWORK=off GOPROXY=off GOTOOLCHAIN=local
base=$(pwd)
dest=$1
mkdir "$dest"
dest=$(cd "$dest" && pwd)
go build -trimpath -o "$dest/builder" build.go
for caseid in pure init global indirect shared unsupported; do
 cd "$base"
 dir=$dest/$caseid
 mkdir "$dir"
 cp -R fixtures "$dir/src"
 cp go.mod "$dir/src"
 cd "$dir/src"
 case $caseid in
 pure) ;;
 shared) cp shared.src course/extra.go ;;
 *) cp "$caseid.src" player/extra.go ;;
 esac
 if [ "$caseid" = global ]; then sed -i 's/return "Ready "/return first + " Ready "/' player/player.go; fi
 if [ "$caseid" = unsupported ]; then
  go build -o "$dest/unsupported-native" .
  if "$dest/builder" auto ../auto 2>../error; then exit 1; fi
  grep 'unsupported .*GoStmt' ../error
  continue
 fi
 go run . >../native.txt
 for mode in auto bundle unsafe; do
  "$dest/builder" "$mode" "../$mode"
 done
done
