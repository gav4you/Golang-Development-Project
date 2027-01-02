#!/bin/sh
set -eu
for opt in 0 2; do
 gcc -std=c11 -Wall -Werror -O"$opt" -fno-fast-math native.c -o "$1/check$opt"
 for x in old new;do
  "$1/check$opt" signed < "$1/${x}S"
  "$1/check$opt" unsigned < "$1/${x}U"
 done
done
