#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS >/dev/null
mkdir "${1:?new output directory outside kit}"
d=$(cd "$1" && pwd)
sh prepare.sh "$d/work"
cp "${3:-n/routes.txt}" "$d/plan"
sh "$d/work/build.sh" "$d/run" "${2:-exact}" "$d/plan"
