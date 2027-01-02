#!/bin/sh
set -eu
umask 077
sh freeze.sh app "${1:?new directory outside input}"
out=$(cd "$1" && pwd)
export GOENV=off GOOS=linux GOARCH=amd64 GOAMD64=v1 GOTOOLCHAIN=local GOWORK=off GOPROXY=off CGO_ENABLED=0 GOFLAGS=-buildvcs=false
case "$(go version)" in "go version go1.26.12 linux/amd64") ;; *) echo 'local Go 1.26.12 linux/amd64 required' >&2; exit 1;; esac
n=${2:-2}; v=${3:-1}
go build -trimpath -o "$out/pages" page.go
(cd "$out/tree"; sh build.sh "$out/base" "$n" "$v" 1 1797757200)
"$out/pages" "$out/base/v1/public" "$out/proof" 2 1
diff -ru preview/page "$out/proof"
"$out/pages" "$out/base/site/public" "$out/site" "$n" "$v"
