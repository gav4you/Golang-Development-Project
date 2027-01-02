#!/bin/sh
set -eu
mkdir "$1"
node route.mjs / "$1/root.json" &
a=$!
node route.mjs /repo/ "$1/repo.json" &
b=$!
wait "$a"
wait "$b"
