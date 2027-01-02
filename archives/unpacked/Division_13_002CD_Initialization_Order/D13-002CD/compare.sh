#!/bin/sh
set -eu
export GOFLAGS=-buildvcs=false GOWORK=off GOTOOLCHAIN=local GOPROXY=off CGO_ENABLED=0
dest=$(cd "$1" && pwd)
for c in order override; do
 cd "$dest/$c"
 cp -R src legacy
 sed -i 's/go 1.26.12/go 1.21/' legacy/go.mod
 (cd legacy; export GOROOT=$GO21 PATH=$GO21/bin:$PATH; go run . >../native21.txt; gopherjs build -o ../gopher.js .)
 cmp native21.txt native.txt
 (cd src; export GOROOT=$GO27 PATH=$GO27/bin:$PATH; go run . >../native27.txt; goesm build -o ../esm .)
 cmp native27.txt native.txt
done
