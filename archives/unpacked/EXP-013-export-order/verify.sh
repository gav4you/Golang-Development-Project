#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
temp=$(mktemp)
trap 'rm -f "$temp"' EXIT
node experiment.mjs --replay > "$temp"
cmp "$temp" results.json
echo 'Order and resolver replay matched. File checks use recorded observations.'
if [ "$#" -gt 0 ]; then
  root=$(cd "$1" && pwd)
  node experiment.mjs "$root" > "$temp"
  cmp "$temp" results.json
  (cd "$root"
   for flag in '' '--conditions=browser'; do
      node $flag --input-type=module -e '
       import {strict as assert} from "node:assert";
       import {fileURLToPath} from "node:url";
       import {resolve} from "node:path";
       const got=fileURLToPath(import.meta.resolve("supports-color"));
       assert.equal(got,resolve("node_modules/supports-color/index.js"));
       console.log(process.execArgv.includes("--conditions=browser")?"host + browser":"host","-> supports-color/index.js");
      '
   done)
   echo 'Live manifest hashes, targets and presence observations matched.'
fi
