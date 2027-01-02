#!/bin/sh
set -eu
python3 -B serve.py >&2 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true' EXIT
sleep 1
kill -0 "$pid"
timeout 90 node smoke.mjs
