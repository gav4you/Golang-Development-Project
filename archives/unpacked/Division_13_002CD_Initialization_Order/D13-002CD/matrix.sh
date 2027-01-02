#!/bin/sh
set -eu
export GOFLAGS=-buildvcs=false GOWORK=off GOTOOLCHAIN=local GOPROXY=off
base=$(pwd)
mkdir "$1"
dest=$(cd "$1" && pwd)
go build -trimpath -o "$dest/builder" build.go
go run ./cmd/cues | sed 's/registry.Trace()/registry.Dispatch()/' >"$dest/cues.go"
for c in order override; do
 cd "$base"
 d=$dest/$c
 mkdir "$d"
 cp -R fixtures "$d/src"
 cp -R extra/. "$d/src/"
 cp go.mod "$d/src/"
 cp "$dest/cues.go" "$d/src/player/player.go"
 if [ "$c" = override ]; then cp override.src "$d/src/player/z.go"; fi
 cd "$d/src"
 go run . >../native.txt
 for mode in auto bundle packages dfs unsafe; do
 "$dest/builder" "$mode" "../$mode"
 done
done
