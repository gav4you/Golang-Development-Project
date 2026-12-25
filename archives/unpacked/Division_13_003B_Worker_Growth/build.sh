#!/bin/sh
set -eu
export GOPROXY=off GOWORK=off GOTOOLCHAIN=local GOFLAGS=-buildvcs=false CGO_ENABLED=0
sh reference.sh "${1:?fresh output directory required}"
go run ./cmd/catalog "$1/candidate/public" "$1/site" "${2:-1}" "${3:-plain}"
