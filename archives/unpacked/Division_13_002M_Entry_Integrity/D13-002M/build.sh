#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
# Builds are offline. Do not expose intermediate directories.
n=${2:-2}
v=${3:-1}
mkdir "${1:?new external build directory required}"
d=$(cd "$1" && pwd)
export GOENV=off GOOS=linux GOARCH=amd64 GOAMD64=v1 GOTOOLCHAIN=local GOWORK=off GOPROXY=off CGO_ENABLED=0 GOFLAGS=-buildvcs=false
(cd prev && sh build.sh "$d/previous" "$n" "$v")
go build -trimpath -o "$d/bind" entry.go
"$d/bind" "$d/previous/base/v1/public" "$d/check" 2 1
diff -ru preview "$d/check"
"$d/bind" "$d/previous/base/site/public" "$d/candidate" "$n" "$v"
mv "$d/candidate" "$d/site"
