#!/bin/sh
# Uses only a reviewed snapshot and the ordinary SDK. Never rebuild from the live tree.
set -eu
umask 077
out=${1:?fresh directory outside the app}
sh freeze.sh app "$out"
d=$(cd "$out" && pwd)
cd "$d/tree"
export GOENV=off GOOS=linux GOARCH=amd64 GOAMD64=v1 GOTOOLCHAIN=local GOWORK=off GOPROXY=off CGO_ENABLED=0 GOFLAGS=-buildvcs=false
case "$(go version)" in "go version go1.26.12 linux/amd64") ;; *) echo 'local Go 1.26.12 linux/amd64 required' >&2; exit 1;; esac
go version > "$d/toolchain"
(cd j/prior/base/seed/src && go list -deps -json .) > "$d/packages.json"
sh build.sh "$d/output" "${2:-2}" "${3:-1}" "${4:?publication}" "${5:?issued}"
