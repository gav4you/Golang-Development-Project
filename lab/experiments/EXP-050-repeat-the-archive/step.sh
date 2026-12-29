#!/bin/bash
# Runs one step of steps.tsv in a fresh copy of its kit. run.sh starts it inside the container.
kit=$1 folder=$2 kind=$3 command=$4
. /lab/helpers.sh
set -e
out=$(mktemp -d)
work=$(mktemp -d)
unpack "$kit" "$work"
cd "$work/$folder"
eval "$command"
