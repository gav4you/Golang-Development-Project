#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir "${1:?new workspace outside the kit}"
cp -R n/. "$1/"
cp overlay/* "$1/"
cp -R raw/js-observed "$1/"
mv "$1/preview" "$1/baseline-preview"
cp -R preview/. "$1/preview/"
