#!/bin/bash
# Builds every program for the browser, with the Go version and experiment given:
#   ./build.sh go1.27.5
#   ./build.sh go1.27.5 nojsonv2
set -euo pipefail
cd "$(dirname "$0")"
export GOTOOLCHAIN=$1 GOEXPERIMENT=${2:-} GOOS=js GOARCH=wasm
out=out/$1${2:+-$2}
mkdir -p "$out"
go version
for program in programs/*/; do
	go build -trimpath -ldflags="-s -w" -o "$out/$(basename "$program").wasm" "./$program"
done
cp "$(go env GOROOT)/lib/wasm/wasm_exec.js" "$out/"
