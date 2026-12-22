#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 fetch.py
npm ci --ignore-scripts --no-fund --no-audit
node_modules/.bin/esbuild oracle.ts --bundle --global-name=oracle --outfile=oracle.js --platform=browser
go mod download
go mod verify
go test -buildvcs=false ./...
go build -buildvcs=false -o measure .
python3 compare.py "$@"
