#!/bin/sh
set -eu
export GOENV=off GOWORK=off GOFLAGS=-buildvcs=false GOPROXY=https://proxy.golang.org GOSUMDB=sum.golang.org
mkdir -p ../bins030
export GOBIN=$(realpath ../bins030)
GOTOOLCHAIN=go1.21.13 go version
GOTOOLCHAIN=go1.26.12 go install github.com/gopherjs/gopherjs@v1.21.1
export GOTOOLCHAIN=go1.27.3
go install github.com/goesm-dev/goesm/cmd/goesm@v0.0.1-beta.9
go install github.com/s4wave/goscript/cmd/goscript@v0.6.9
go install github.com/evanw/esbuild/cmd/esbuild@v0.28.2
