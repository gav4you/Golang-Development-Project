#!/bin/sh
set -eu
umask 077
d=$1
for x in order override unordered; do
 mkdir "$d/$x"
 cp -RP "archive/$x/src" "$d/$x/src"
 sh m/prev/inventory.sh "$d/$x/src" "$d/$x/pin"
 case "$x" in
 order) h=fdba3421ccaa7274243989de7e5c9039742066de3e54917a4ba3d17b13800dee;;
 override) h=4e92aa73d3347b9206b3c604ab0d747324eccb56d1f5b8091ff2385c01d653d0;;
 unordered) h=dcef1483f1e82dc3334a28c9a24a56a48fe4f7b3fc60c7d319a7ab35e8f576a6;;
 esac
 actual=$(sha256sum <"$d/$x/pin"); test "${actual%% *}" = "$h"
done
