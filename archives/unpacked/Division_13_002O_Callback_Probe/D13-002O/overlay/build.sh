#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
mkdir "${1:?new external directory}"
d=$(cd "$1" && pwd)
mode=${2:-exact}
cp "${3:-routes.txt}" "$d/routes"
n=$(awk 'END{print NR}' "$d/routes")
export GOENV=off GOOS=linux GOARCH=amd64 GOAMD64=v1 GOTOOLCHAIN=local GOWORK=off GOPROXY=off CGO_ENABLED=0 GOFLAGS=-buildvcs=false
test "$(go version)" = 'go version go1.26.12 linux/amd64'
sh snapshot.sh "$d"
for x in order override unordered; do
 (cd "$d/$x/src" && go build -trimpath -o ../native .)
 GODEBUG=inittrace=1 "$d/$x/native" >"$d/$x/out" 2>"$d/$x/trace"
 cmp "$d/$x/out" "archive/$x/native.txt"
done
sh capture.sh "$d"
for fixture in order override; do cmp "$d/$fixture/observed.txt" "js-observed/$fixture.txt"; done
sh m/build.sh "$d/base" "$n" 1
go build -trimpath -o "$d/profiles" profiles.go
for k in exact shared; do
 "$d/profiles" "$d/base/check" "$d/proof-$k" "$k" routes.txt
 diff -ru "preview/$k" "$d/proof-$k"
done
"$d/profiles" "$d/base/site" "$d/candidate" "$mode" "$d/routes"
if "$d/profiles" "$d/base/check" "$d/should-fail" exact negative.txt >"$d/rejection.log" 2>&1; then exit 1; fi
test ! -e "$d/should-fail"
grep -q "outside reviewed startup profiles" "$d/rejection.log"
mv "$d/candidate" "$d/site"
