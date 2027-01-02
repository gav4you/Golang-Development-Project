#!/bin/sh
set -eu
: "${CHROME:?set CHROME to the Chromium binary}"
export GOFLAGS=-buildvcs=false GOWORK=off
. ./env.sh
mkdir "$1"
d=$(realpath "$1")
python make.py
python control.py "$d/control.json"
tools="native wasm goesm goscript gopherjs"
python matrix.py "$d/build" $tools
python browser.py "$d/build" "$d/raw"
SWEEP=1 python matrix.py "$d/stress" $tools
python browser.py "$d/stress" "$d/wide"
sh hold.sh "$d/check" "$d/hold"
python verify.py "$d"
